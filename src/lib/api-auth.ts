import { NextResponse } from "next/server";
import {
  getSessionFromCookies,
  SESSION_COOKIE_NAME,
  SessionPayload,
  signSessionToken,
  toSafeUser,
} from "./auth";
import { findUserById } from "./data/store";
import { SafeUser, UserRole } from "./saas-types";

export async function getAuthenticatedUser(): Promise<{
  session: SessionPayload;
  user: SafeUser;
} | null> {
  const session = await getSessionFromCookies();
  if (!session) return null;

  const userRecord = await findUserById(session.userId);
  if (!userRecord || !userRecord.isActive) {
    return null;
  }

  return {
    session,
    user: toSafeUser(userRecord),
  };
}

export async function requireApiAuth(
  allowedRoles?: UserRole[]
): Promise<
  | { ok: true; user: SafeUser; session: SessionPayload }
  | { ok: false; response: NextResponse }
> {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required. Please sign in.", code: "UNAUTHORIZED" },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(auth.user.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "You do not have permission to access this resource.",
          code: "FORBIDDEN",
        },
        { status: 403 }
      ),
    };
  }

  return { ok: true, user: auth.user, session: auth.session };
}

export function attachSessionCookie(
  res: NextResponse,
  user: SafeUser,
  rememberMe = false
): NextResponse {
  const token = signSessionToken(
    {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      isDemo: user.isDemo,
    },
    rememberMe
  );

  const isHttpsProd = Boolean(process.env.VERCEL);

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsProd,
    path: "/",
    maxAge: rememberMe ? 60 * 60 * 24 * 14 : 60 * 60 * 12,
  });

  return res;
}

export function clearSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: Boolean(process.env.VERCEL),
    path: "/",
    maxAge: 0,
  });
  return res;
}
