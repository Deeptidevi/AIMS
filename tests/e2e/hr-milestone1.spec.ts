import { expect, test } from "@playwright/test";

test.describe("AIM HRMS Milestone 1 Real-Browser & Neon E2E", () => {
  test.skip(
    !process.env.E2E_DB_READY,
    "Set E2E_DB_READY=1 after configuring Neon .env and running prisma migrate deploy + prisma:seed",
  );

  test("verifies HR Management sidebar gating across profiles and Neon persistence of HR Settings", async ({
    page,
  }) => {
    const email = process.env.SEED_ADMIN_EMAIL ?? "admin@fundsroom.in";
    const password = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe!2026";

    // 1. Login via real backend & Neon
    await page.goto("/login");
    await page.getByLabel(/email address/i).fill(email);
    await page.getByLabel(/password/i).fill(password);
    await page.getByRole("button", { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("hr-management-nav-section")).toBeVisible();
    await expect(page.getByRole("link", { name: "HR Settings" })).toBeVisible();

    // 2. Switch profile to SALES_MANAGER -> HR Management section disappears & /hr/settings blocked
    await page.getByRole("button", { name: /switch profile/i }).click();
    await page.getByRole("button", { name: /sales manager/i }).click();
    await expect(page.locator("aside").getByText("Sales Manager", { exact: true })).toBeVisible();

    await expect(page.getByTestId("hr-management-nav-section")).toHaveCount(0);
    const salesApiResp = await page.request.get("/api/v1/hr/settings");
    expect(salesApiResp.status()).toBe(403);

    await page.goto("/hr/settings");
    await expect(page.getByText(/access restricted/i)).toBeVisible();

    // 3. Switch profile to HR_MANAGER -> HR Management visible & /hr/settings loads from Neon
    await page.getByRole("button", { name: /switch profile/i }).click();
    await page.getByRole("button", { name: /hr manager/i }).click();
    await expect(page.locator("aside").getByText("HR Manager", { exact: true })).toBeVisible();

    await expect(page.getByTestId("hr-management-nav-section")).toBeVisible();
    await page.getByRole("link", { name: "HR Settings" }).click();

    await expect(page).toHaveURL(/\/hr\/settings/);
    await expect(page.getByText("HR Settings & Governance")).toBeVisible();
    await expect(page.getByTestId("ppt-weight-total")).toContainText("Active Total: 100%");

    // 4. Edit company website and verify real Neon persistence across browser reload, then restore
    const websiteInput = page.getByLabel(/corporate website/i);
    const originalWebsite = await websiteInput.inputValue();
    const updatedWebsite = "https://hrms.fundsroom.in";

    await websiteInput.fill(updatedWebsite);
    await page.getByRole("button", { name: /save company & onboarding settings/i }).click();
    await expect(
      page.getByText(/hr company branding and onboarding defaults saved/i),
    ).toBeVisible();

    await page.reload();
    await expect(page.getByLabel(/corporate website/i)).toHaveValue(updatedWebsite);

    // Restore original value cleanly
    await page.getByLabel(/corporate website/i).fill(originalWebsite || "https://fundsroom.in");
    await page.getByRole("button", { name: /save company & onboarding settings/i }).click();
    await expect(
      page.getByText(/hr company branding and onboarding defaults saved/i),
    ).toBeVisible();

    // 5. Switch back to Operations Admin and sign out
    await page.getByRole("button", { name: /switch profile/i }).click();
    await page.getByRole("button", { name: /operations admin/i }).click();
    await page.getByRole("button", { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login/);
  });
});
