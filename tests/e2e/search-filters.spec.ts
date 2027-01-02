import { expect, test } from "@playwright/test";

test.describe("Search, filters & API price validation", () => {
  test("feed uses All Categories and never shows legacy All Tech copy", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toContain("All Tech");
    expect(bodyText).not.toContain("Verified Pre-Owned Electronics");
  });

  test("invalid price query parameters fail fast with HTTP 400", async ({
    request,
  }) => {
    for (const qs of [
      "minPrice=50000&maxPrice=1000",
      "minPrice=-1",
      "minPrice=12.5",
      "minPrice=abc",
      "maxPrice=-10",
    ]) {
      const res = await request.get(`/api/listings?${qs}`);
      expect(res.status(), `Expected 400 for ?${qs}`).toBe(400);
      const body = await res.json();
      expect(typeof body.error).toBe("string");
    }
  });

  test("vertical switch clears incompatible filters on interactive feed", async ({
    page,
  }) => {
    await page.goto("/?vertical=electronics&storage=256GB", {
      waitUntil: "domcontentloaded",
    });
    const vehiclesTab = page.getByRole("button", { name: /^Vehicles$/i });
    if (await vehiclesTab.count()) {
      await vehiclesTab.first().click();
      await expect(page).not.toHaveURL(/storage=/);
      await expect(page).not.toHaveURL(/battery=/);
    }
  });

  test("invalid inline price range displays error and avoids crashing", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    let minInput = page.locator('input[placeholder*="Min"]:visible').first();
    let maxInput = page.locator('input[placeholder*="Max"]:visible').first();

    if (!(await minInput.count())) {
      const filtersBtn = page.getByRole("button", { name: /filters/i }).first();
      if (await filtersBtn.count()) {
        await filtersBtn.click();
        minInput = page.locator('input[placeholder*="Min"]:visible').first();
        maxInput = page.locator('input[placeholder*="Max"]:visible').first();
      }
    }

    test.skip(!(await minInput.count()), "Price inputs hidden on this viewport layout");
    await minInput.fill("50000");
    await maxInput.fill("1000");
    await maxInput.blur();
    await expect(page.locator("body")).toContainText(/greater|cannot|min/i);
  });
});
