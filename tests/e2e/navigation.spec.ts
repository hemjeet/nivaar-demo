import { expect, test } from "@playwright/test";

test.describe("Public navigation & legal routes", () => {
  test("homepage renders brand header, main landmark, and footer links", async ({
    page,
  }) => {
    const res = await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(res?.status()).toBe(200);

    await expect(page.locator("#main-content")).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Nivaar Marketplace home" })
    ).toBeVisible();
    await expect(
      page.locator("footer").getByRole("img", { name: "Nivaar Marketplace" })
    ).toBeVisible();
    await expect(page.locator("footer")).toContainText("Properties");
  });

  test("mobile navigation menu toggles cleanly on small screens", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "Mobile-only menu control");
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const toggle = page.getByRole("button", { name: "Open menu" });
    await expect(toggle).toBeVisible();
    await toggle.click();
    const mobileNav = page.getByRole("navigation", { name: "Mobile navigation" });
    await expect(mobileNav).toBeVisible();
    await expect(
      mobileNav.getByRole("link", { name: "Trust & Verify" })
    ).toBeVisible();
  });

  test("policy and verification pages render without duplicate brand titles", async ({
    page,
  }) => {
    for (const [route, expectedHeading, expectedCanonical] of [
      ["/terms", "Terms of Service", "/terms"],
      ["/privacy", "Privacy Policy", "/privacy"],
      ["/verify", "Email Verification", "/verify"],
    ]) {
      const res = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole("heading", { name: expectedHeading })).toBeVisible();

      const title = await page.title();
      const brandMatches = title.match(/Nivaar Marketplace/gi) || [];
      expect(brandMatches.length, `Duplicate brand in title for ${route}: ${title}`).toBeLessThanOrEqual(1);

      const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
      expect(canonical).toContain(expectedCanonical);
    }
  });

  test("/trust redirects cleanly to /verify", async ({ page }) => {
    const res = await page.goto("/trust", { waitUntil: "domcontentloaded" });
    expect(res?.status()).toBe(200);
    await expect(page).toHaveURL(/\/verify$/);
  });
});
