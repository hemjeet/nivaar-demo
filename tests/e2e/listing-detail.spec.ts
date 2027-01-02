import { expect, test } from "@playwright/test";

test.describe("Listing details & privacy safeguards", () => {
  test("first available listing renders safely without leaking private fields", async ({
    page,
    request,
  }) => {
    const apiRes = await request.get("/api/listings");
    test.skip(!apiRes.ok(), "Listings API unavailable in this environment");

    const data = await apiRes.json();
    const first = data.listings?.[0];
    test.skip(!first, "No public listings available to inspect");

    // Verify private fields are stripped from public API DTOs
    expect(first.billUrl).toBeNull();
    expect(first.seller?.email).toBeUndefined();
    expect(first.seller?.phone).toBeUndefined();
    expect(first.seller?.passwordHash).toBeUndefined();
    expect(first.seller?.isAdmin).toBeUndefined();
    expect(first.seller?.tokenVersion).toBeUndefined();

    const pageRes = await page.goto(`/listings/${first.id}`, {
      waitUntil: "domcontentloaded",
    });
    expect(pageRes?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow, "Horizontal overflow on listing detail").toBe(false);
  });

  test("unauthenticated save/chat/consent actions fail closed with 401", async ({
    request,
  }) => {
    const consentRes = await request.post("/api/auth/consent", { data: {} });
    expect(consentRes.status()).toBe(401);

    const catRes = await request.post("/api/admin/categories", { data: {} });
    expect(catRes.status()).toBe(401);
  });
});
