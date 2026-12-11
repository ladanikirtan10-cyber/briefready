import { test, expect } from "@playwright/test";

test.describe("BriefReady End-to-End Flow", () => {
  test("Landing page renders without console errors and interactive preview traces quotes", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Great projects start with clear requirements/i })
    ).toBeVisible();

    // Switch interactive preview sample to Skincare E-Commerce
    await page.getByRole("button", { name: "Skincare E-Commerce" }).click();
    await expect(page.getByText(/handmade skincare brand/i).first()).toBeVisible();

    // Navigate directly to workspace without login (works on both desktop and mobile viewports)
    const menuBtn = page.getByRole("button", { name: "Open navigation menu" });
    if (await menuBtn.isVisible()) {
      await menuBtn.click();
    }
    await page.getByRole("link", { name: "Launch Workspace" }).first().click();
    await expect(page).toHaveURL(/\/workspace/);
    await expect(page.getByLabel("Paste your client project request")).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test("Full workspace workflow: analyse example, edit, brief, deliverables, questions, persistence & export", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/workspace");

    // Empty submission validation
    await page.getByRole("button", { name: "Analyse Request" }).click();
    await expect(
      page.getByRole("region", { name: "Client request input" }).getByRole("alert")
    ).toContainText("at least 3 characters");

    // Load Business Website example & run analysis
    await page.getByRole("button", { name: "Business Website" }).click();
    await page.getByRole("button", { name: "Analyse Request" }).click();

    // Verify results dashboard appears
    await expect(page.getByLabel("Brief overview")).toBeVisible();
    await expect(page.getByText("Original Client Request")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Confirmed Requirements/i })
    ).toBeVisible();

    // Verify click-to-trace highlights quoted text in Original Client Request
    const highlightedMark = page.locator("aside mark");
    await expect(highlightedMark).toBeVisible();

    // Verify responsive layout has no horizontal overflow
    const hasOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 2;
    });
    expect(hasOverflow).toBe(false);

    // Grant clipboard permissions where supported and test Copy Brief
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});

    // Switch to Editable Brief tab and check Tiptap + "To be confirmed."
    await page.getByRole("tab", { name: /Editable Brief/i }).click();
    await expect(page.locator(".tiptap-brief-editor .ProseMirror")).toContainText(
      "To be confirmed."
    );
    await page.getByRole("button", { name: "Copy Brief" }).click();
    await expect(page.getByText(/copied/i).first()).toBeVisible();

    // Edit the Tiptap brief directly
    const editor = page.locator(".tiptap-brief-editor .ProseMirror");
    await editor.click();
    await page.keyboard.type("Client confirmed via WhatsApp call. ");
    await expect(editor).toContainText("Client confirmed via WhatsApp call.");

    // Switch to Deliverables tab, toggle an item & add custom item
    await page.getByRole("tab", { name: /Deliverables/i }).click();
    const firstCheckbox = page.getByRole("checkbox").first();
    await firstCheckbox.click();
    await expect(firstCheckbox).toHaveAttribute("aria-checked", "true");

    await page
      .getByPlaceholder("Deliverable name (e.g., Menu PDF upload)")
      .fill("Seasonal Cake PDF");
    await page.getByRole("button", { name: "Add Deliverable" }).click();
    await expect(page.getByText("Seasonal Cake PDF")).toBeVisible();

    // Switch to Client Questions tab & mark first question answered
    await page.getByRole("tab", { name: /Client Questions/i }).click();
    await page.getByRole("button", { name: "Mark Answered" }).first().click();
    await expect(page.getByText("Answered").first()).toBeVisible();

    // Persistence check across full page reload
    await page.reload();
    await expect(page.getByLabel("Brief overview")).toBeVisible();
    await page.getByRole("tab", { name: /Deliverables/i }).click();
    await expect(page.getByText("Seasonal Cake PDF")).toBeVisible();

    // Export check (download event)
    await page.getByRole("tab", { name: /Editable Brief/i }).click();
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export .md" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain("-brief.md");

    expect(consoleErrors).toEqual([]);
  });
});
