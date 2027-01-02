import { expect, test } from "@playwright/test";

test.describe("Accessibility, responsive overflow, SEO & error states", () => {
  test("no horizontal overflow and skip link exists on core routes", async ({
    page,
  }) => {
    for (const route of ["/", "/terms", "/privacy", "/verify"]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(overflow, `Horizontal overflow on ${route}`).toBe(false);

      const skipLink = page.locator('a[href="#main-content"]');
      await expect(skipLink).toHaveCount(1);

      const imgsMissingAlt = await page.evaluate(() =>
        Array.from(document.querySelectorAll("img")).filter(
          (img) => !img.hasAttribute("alt")
        ).length
      );
      expect(imgsMissingAlt, `Images missing alt on ${route}`).toBe(0);
    }
  });

  test("unknown routes render branded 404 page", async ({ page }) => {
    const res = await page.goto("/definitely-missing-route-e2e", {
      waitUntil: "domcontentloaded",
    });
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: /not found/i })).toBeVisible();
  });

  test("private and transactional routes emit noindex, nofollow", async ({
    page,
  }) => {
    for (const route of ["/dashboard", "/messages", "/sell", "/admin"]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      const robots = await page
        .locator('meta[name="robots"]')
        .first()
        .getAttribute("content");
      expect(robots || "", `Missing noindex on ${route}`).toMatch(/noindex/i);
    }
  });

  test("health, robots.txt, and sitemap.xml respond cleanly without secret leaks", async ({
    request,
  }) => {
    const health = await request.get("/api/health");
    expect([200, 503]).toContain(health.status());
    const healthText = await health.text();
    expect(healthText).not.toMatch(/postgres|password|secret|supabase/i);

    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toMatch(/User-Agent:/i);

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("<urlset");
  });

  test("security headers are present on HTML responses", async ({ request }) => {
    const res = await request.get("/terms");
    const h = res.headers();
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["referrer-policy"]).toBeTruthy();
    expect(h["content-security-policy"]).toBeTruthy();
    expect(h["strict-transport-security"]).toBeTruthy();
  });
});
