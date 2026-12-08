import { expect, test } from "@playwright/test";

test.describe("Module 1 — Master Dashboard Real-Browser & Neon E2E", () => {
  test.skip(
    !process.env.E2E_DB_READY,
    "Set E2E_DB_READY=1 after configuring Neon .env and running prisma migrate deploy + prisma:seed",
  );

  test("renders actual AIM Master Performance Dashboard, applies filters/shortcuts, and persists on refresh", async ({
    page,
  }) => {
    const email = process.env.SEED_ADMIN_EMAIL ?? "admin@fundsroom.in";
    const password = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe!2026";

    await page.goto("/");
    await expect(page).toHaveURL(/\/login/);

    await page.getByLabel(/email address/i).fill(email);
    await page.getByLabel(/password/i).fill(password);
    await page.getByRole("button", { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { name: "Master Dashboard", level: 1 })).toBeVisible();
    await expect(
      page.getByText("Targets, achievement, pipeline, conversion and team performance."),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "AIM Master Performance Dashboard" }),
    ).toBeVisible();

    // Ensure Phase 1 placeholder text is gone
    await expect(page.getByText(/Phase 1 Foundation Ready/i)).toHaveCount(0);

    // Verify all 6 KPI cards exist inside the KPI region
    const kpiRegion = page.getByRole("region", { name: "Key performance indicators" });
    await expect(kpiRegion.getByText("Overall Completion")).toBeVisible();
    await expect(kpiRegion.getByText("Assigned Records")).toBeVisible();
    await expect(kpiRegion.getByText("Unique Worked")).toBeVisible();
    await expect(kpiRegion.getByText("Connection Rate")).toBeVisible();
    await expect(kpiRegion.getByText("Meetings")).toBeVisible();
    await expect(kpiRegion.getByText("Lead → C4")).toBeVisible();

    // Test Today shortcut updates URL & triggers dashboard query
    const todayResponsePromise = page.waitForResponse(
      (res) => res.url().includes("/api/v1/dashboard/master") && res.status() === 200,
    );
    await page.getByRole("button", { name: "Today" }).click();
    await todayResponsePromise;

    const fromVal = await page.getByLabel("From Date").inputValue();
    const toVal = await page.getByLabel("To Date").inputValue();
    expect(fromVal).toBe(toVal);

    // Test This Month shortcut (may hit TanStack Query cache since initial mount used This Month)
    await page.getByRole("button", { name: "This Month" }).click();
    expect(await page.getByLabel("From Date").inputValue()).toMatch(/-01$/);

    // Test Refresh button triggers fresh backend fetch
    const refreshRespPromise = page.waitForResponse(
      (res) => res.url().includes("/api/v1/dashboard/master") && res.status() === 200,
    );
    await page.getByRole("button", { name: /refresh dashboard/i }).click();
    await refreshRespPromise;

    // Test Caller dropdown & Apply + browser refresh persistence
    const callerSelect = page.getByLabel("Caller");
    const options = await callerSelect.locator("option").all();
    expect(options.length).toBeGreaterThanOrEqual(2);
    const firstCallerValue = await options[1]!.getAttribute("value");

    const callerRespPromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/v1/dashboard/master") &&
        res.url().includes(`callerId=${firstCallerValue}`) &&
        res.status() === 200,
    );
    await callerSelect.selectOption(firstCallerValue!);
    await callerRespPromise;

    await page.getByRole("button", { name: "Apply" }).click();
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "AIM Master Performance Dashboard" }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Key performance indicators" }).getByText("Overall Completion"),
    ).toBeVisible();
    await expect(page.getByLabel("Caller")).toHaveValue(firstCallerValue!);
  });
});
