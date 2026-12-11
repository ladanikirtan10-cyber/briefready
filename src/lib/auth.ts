import crypto from "node:crypto";
import { cookies } from "next/headers";
import { SafeUser, UserRole } from "./saas-types";

export const SESSION_COOKIE_NAME = "briefready_session";

const EPHEMERAL_FALLBACK_SECRET = crypto
  .createHash("sha256")
  .update("briefready-local-dev-session-fallback-key")
  .digest("hex");

export function isProductionSessionSecretConfigured(): boolean {
  return Boolean(process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16);
}

function getSigningSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  return EPHEMERAL_FALLBACK_SECRET;
}

/**
 * Hashes a plaintext password using Node crypto.scryptSync with a random 16-byte salt.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

/**
 * Verifies a plaintext password against a stored salt:hash string using timingSafeEqual.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const originalBuf = Buffer.from(originalHex, "hex");
    if (derived.length !== originalBuf.length) return false;
    return crypto.timingSafeEqual(derived, originalBuf);
  } catch {
    return false;
  }
}

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  isDemo: boolean;
  exp: number;
}

function base64UrlEncode(value: string): string {
  return Buffer.from(value, "utf8").toString("base64url");
}

function base64UrlDecode(value: string): string {
  return Buffer.from(value, "base64url").toString("utf8");
}

export function signSessionToken(payload: Omit<SessionPayload, "exp">, rememberMe = false): string {
  const ttlSeconds = rememberMe ? 60 * 60 * 24 * 14 : 60 * 60 * 12; // 14d vs 12h
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = base64UrlEncode(JSON.stringify(fullPayload));
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  try {
    const expectedSig = crypto
      .createHmac("sha256", getSigningSecret())
      .update(encoded)
      .digest("base64url");
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const decoded = JSON.parse(base64UrlDecode(encoded)) as SessionPayload;
    if (!decoded.userId || !decoded.role || !decoded.exp) return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    return verifySessionToken(raw);
  } catch {
    return null;
  }
}

export function roleHomePath(role: UserRole): string {
  if (role === "client") return "/client";
  if (role === "admin") return "/admin";
  return "/freelancer";
}

export function toSafeUser(user: {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  isDemo: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}): SafeUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    isActive: user.isActive,
    isDemo: user.isDemo,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}
