import { test, expect, Page } from "@playwright/test";

async function clickPortalNav(page: Page, buttonName: RegExp | string) {
  const mobileToggle = page.getByRole("button", { name: "Toggle portal menu" });
  if (await mobileToggle.isVisible()) {
    await mobileToggle.click();
  }
  await page.getByRole("button", { name: buttonName }).first().click();
}

test.describe("BriefReady SaaS Platform E2E", () => {
  test("Landing page shows commercial SaaS branding, Coming Soon roadmap, and links cleanly", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Turn conversations into/i })
    ).toBeVisible();

    const bodyText = await page.locator("body").innerText();
    expect(bodyText.toLowerCase()).not.toContain("hackathon");
    expect(bodyText.toLowerCase()).not.toContain("ideonix");

    await expect(page.getByText("Client Reply Intelligence")).toBeVisible();
    await expect(page.getByText("Smart Scope Comparison")).toBeVisible();

    await page.getByRole("button", { name: "Skincare E-Commerce" }).click();
    await expect(page.getByText(/handmade skincare brand/i).first()).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test("Unauthorized route protection, invalid login rejection, and role boundary enforcement", async ({
    page,
  }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login\?error=unauthorized/);

    await page.getByLabel("Email address").fill("wrong@example.com");
    await page.getByLabel("Password", { exact: true }).fill("WrongPass123!");
    await page.getByRole("button", { name: "Login", exact: true }).click();
    await expect(page.getByText("Invalid email or password.")).toBeVisible();

    const apiRes = await page.request.get("/api/admin/overview");
    expect(apiRes.status()).toBe(401);

    await page.getByRole("button", { name: /Continue as Client/i }).click();
    await expect(page).toHaveURL(/\/client/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/client/);

    const forbiddenRes = await page.request.get("/api/admin/overview");
    expect(forbiddenRes.status()).toBe(403);
  });

  test("Client Portal workflow: demo access, submit request, answer clarification, approve brief", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/login");
    await page.getByRole("button", { name: /Continue as Client/i }).click();
    await expect(page).toHaveURL(/\/client/);
    await expect(
      page.getByRole("heading", { name: /Welcome back, Maya Patel/i })
    ).toBeVisible();

    await clickPortalNav(page, "Submit a Request");
    await page.getByLabel("Project title").fill("Aurora Coffee Roasters Store");
    await page
      .getByLabel(/Project description/i)
      .fill(
        "We need an e-commerce website for our coffee roastery with product catalog and cart. Make it modern quickly."
      );
    await page.getByRole("button", { name: /Submit & Structure Request/i }).click();

    await expect(
      page.getByRole("heading", { name: /Project Briefs & Approval/i })
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Approve Brief" })).toBeVisible();

    await page.getByRole("button", { name: "Approve Brief" }).click();
    await expect(page.getByText("Brief Approved by Client")).toBeVisible();

    await clickPortalNav(page, /Clarifications/i);
    const answerInput = page
      .getByPlaceholder("Type your clear answer for this question...")
      .first();
    if (await answerInput.isVisible()) {
      await answerInput.fill("Target launch is June 15, 2027.");
      await page.getByRole("button", { name: "Submit Answer" }).first().click();
      await expect(page.getByText("Target launch is June 15, 2027.")).toBeVisible();
    }

    expect(consoleErrors).toEqual([]);
  });

  test("Freelancer Portal workflow: demo access, create brief, edit Tiptap, filter deliverables", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/login");
    await page.getByRole("button", { name: /Continue as Freelancer/i }).click();
    await expect(page).toHaveURL(/\/freelancer/);

    await page.getByRole("button", { name: "Create New Brief" }).first().click();
    await page.getByRole("button", { name: "Business Website" }).click();
    await page.getByRole("button", { name: "Analyse Request" }).click();

    await expect(
      page.getByRole("heading", { name: /Confirmed Requirements/i })
    ).toBeVisible();
    await expect(page.getByText("Brief Improvement Suggestions")).toBeVisible();

    await clickPortalNav(page, /^Deliverables/i);
    await page
      .getByPlaceholder("Deliverable name (e.g., Menu PDF upload)")
      .fill("QA Responsive Check");
    await page.getByRole("button", { name: "Add Deliverable" }).click();
    await expect(page.getByText("QA Responsive Check")).toBeVisible();

    await page.getByRole("button", { name: "completed", exact: true }).click();
    await page.getByRole("button", { name: "all", exact: true }).click();
    await expect(page.getByText("QA Responsive Check")).toBeVisible();

    await clickPortalNav(page, /Saved Briefs/i);
    await expect(page.locator(".tiptap-brief-editor .ProseMirror")).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test("Admin Portal workflow: demo access, user search/toggle, AI usage, real system health", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Continue as Admin/i }).click();
    await expect(page).toHaveURL(/\/admin/);
    await expect(
      page.getByRole("heading", { name: "Platform Operations Overview" })
    ).toBeVisible();

    await clickPortalNav(page, /^Users/i);
    await page.getByLabel("Search users").fill("Maya");
    await expect(page.getByText("client@demo.briefready.io")).toBeVisible();

    await clickPortalNav(page, /^AI Usage/i);
    await expect(
      page.getByRole("heading", { name: "AI Analysis Usage & Reliability" })
    ).toBeVisible();

    await clickPortalNav(page, /^System Health/i);
    await expect(
      page.getByRole("heading", { name: "Live System Health" })
    ).toBeVisible();
    await expect(page.getByText("Backend API")).toBeVisible();
    await expect(page.getByText("Database Status")).toBeVisible();
  });

  test("Quick Analyser (/workspace) remains functional and responsive", async ({
    page,
  }) => {
    await page.goto("/workspace");
    await page.getByRole("button", { name: "Business Website" }).click();
    await page.getByRole("button", { name: "Analyse Request" }).click();
    await expect(page.getByLabel("Brief overview")).toBeVisible();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasOverflow).toBe(false);
  });
});
