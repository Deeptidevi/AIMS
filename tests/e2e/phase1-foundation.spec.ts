import { expect, test } from "@playwright/test";

test.describe("Phase 1 Foundation Real-Browser & Neon E2E", () => {
  test.skip(
    !process.env.E2E_DB_READY,
    "Set E2E_DB_READY=1 after configuring Neon .env and running prisma migrate deploy + prisma:seed",
  );

  test("complete real-browser authentication, persistence, profile switching, RBAC, logout, and revoked session verification", async ({
    page,
    request,
  }) => {
    const email = process.env.SEED_ADMIN_EMAIL ?? "admin@fundsroom.in";
    const password = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe!2026";

    // 1. Unauthenticated access redirects to /login
    await page.goto("/master-data");
    await expect(page).toHaveURL(/\/login/);

    // 2. Login via real backend & Neon DB
    await page.getByLabel(/email address/i).fill(email);
    await page.getByLabel(/password/i).fill(password);
    await page.getByRole("button", { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/master-data/);
    await expect(page.getByRole("heading", { name: "Master Data", level: 1 })).toBeVisible();

    // 3. Refresh page while authenticated -> session persists
    await page.reload();
    await expect(page).toHaveURL(/\/master-data/);
    await expect(page.locator("aside").getByText("Operations Admin", { exact: true })).toBeVisible();

    // 4. Verify backend roles endpoint succeeds under OPERATIONS_ADMIN
    const adminRolesResp = await page.request.get("/api/v1/users/roles");
    expect(adminRolesResp.status()).toBe(200);

    // 5. Capture active session cookie before logout for revoked-session test
    const cookies = await page.context().cookies();
    const sessionCookie = cookies.find((c) => c.name === "aim_session");
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie?.httpOnly).toBe(true);

    // 6. Switch profile to CALLER_EXECUTIVE
    await page.getByRole("button", { name: /switch profile/i }).click();
    await page.getByRole("button", { name: /caller executive/i }).click();
    await expect(page.locator("aside").getByText("Caller Executive", { exact: true })).toBeVisible();

    // 7. Permission changes immediately: backend rejects roles:read and UI blocks restricted route
    const callerRolesResp = await page.request.get("/api/v1/users/roles");
    expect(callerRolesResp.status()).toBe(403);

    await page.getByRole("link", { name: "C3 — Collaboration" }).click();
    await expect(page.getByText(/access restricted/i)).toBeVisible();

    // 8. Logout
    await page.getByRole("button", { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login/);

    // 9. Access using previously captured revoked session cookie fails with 401
    const revokedResp = await request.get("http://localhost:5179/api/v1/auth/me", {
      headers: {
        Cookie: `aim_session=${sessionCookie!.value}`,
      },
    });
    expect(revokedResp.status()).toBe(401);
  });
});
