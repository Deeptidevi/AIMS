import { expect, test } from "@playwright/test";

test.describe("Module 2 — Master Data Real-Browser & Neon E2E", () => {
  test.skip(
    !process.env.E2E_DB_READY,
    "Set E2E_DB_READY=1 after configuring Neon .env and running prisma migrate deploy + prisma:seed",
  );

  test("renders real Master Data UI, creates lead, persists on refresh, assigns, pushes to D1, and cleans up", async ({
    page,
  }) => {
    const email = process.env.SEED_ADMIN_EMAIL ?? "admin@fundsroom.in";
    const password = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe!2026";
    const uniqueTag = `E2E_${Date.now()}`;
    const companyName = `E2E FinCorp ${uniqueTag}`;
    const phone = `98${String(Date.now()).slice(-8)}`;

    await page.goto("/master-data");
    await expect(page).toHaveURL(/\/login/);

    await page.getByLabel(/email address/i).fill(email);
    await page.getByLabel(/password/i).fill(password);
    await page.getByRole("button", { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/master-data/);
    await expect(page.getByRole("heading", { name: "Master Data", level: 1 })).toBeVisible();
    await expect(page.getByText(/Phase 1 Foundation Ready/i)).toHaveCount(0);

    // Verify progress bars, KPIs, controls
    await expect(page.getByText("Overall Project Progress")).toBeVisible();
    await expect(page.getByText("Current Phase Progress")).toBeVisible();
    const kpiRegion = page.getByRole("region", { name: "Master Data KPIs" });
    await expect(kpiRegion.getByText("Total Data")).toBeVisible();
    await expect(kpiRegion.getByText("Ready to Lead")).toBeVisible();

    // Add Lead via UI modal -> Neon
    await page.getByRole("button", { name: /add lead/i }).click();
    const addDialog = page.getByRole("dialog");
    await addDialog.getByLabel(/company name/i).fill(companyName);
    await addDialog.getByLabel(/contact person/i).fill(`Suresh ${uniqueTag}`);
    await addDialog.getByLabel(/phone/i).fill(phone);
    await addDialog.getByLabel("Sector", { exact: true }).fill("FinTech");
    await addDialog.getByLabel(/verification status/i).selectOption("VERIFIED");
    await addDialog.getByRole("button", { name: /create lead/i }).click();

    await expect(page.getByText(companyName)).toBeVisible();

    // Browser refresh persistence
    await page.reload();
    await page.getByLabel("Search records").fill(companyName);
    await expect(page.getByText(companyName)).toBeVisible();

    // Select record -> Assign Caller -> Push to Lead/D1 -> Soft Delete (clean up test data)
    await page.getByLabel(`Select ${companyName}`).check();
    await page.getByRole("button", { name: /assign selected/i }).click();
    const assignDialog = page.getByRole("dialog");
    const callerSelect = assignDialog.getByLabel(/select caller/i);
    const callerOpt = await callerSelect.locator("option").nth(1).getAttribute("value");
    await callerSelect.selectOption(callerOpt!);
    await assignDialog.getByRole("button", { name: /confirm assignment/i }).click();
    await expect(page.getByText(/Assigned 1 record/i)).toBeVisible();

    await page.getByLabel(`Select ${companyName}`).check();
    await page.getByRole("button", { name: /push to lead\/d1/i }).click();
    await expect(page.getByText(/Pushed 1 record/i)).toBeVisible();

    // Clean up test record via Delete Selected
    await page.getByLabel(`Select ${companyName}`).check();
    await page.getByRole("button", { name: /delete selected/i }).click();
    await page.getByRole("dialog").getByRole("button", { name: /confirm delete/i }).click();
    await expect(page.getByText(/Soft-deleted 1 record/i)).toBeVisible();
  });
});
