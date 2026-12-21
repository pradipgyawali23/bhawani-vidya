import { firefox, webkit } from "playwright-core";
import assert from "node:assert/strict";

const baseURL = process.env.SCHOOL_TEST_URL || "http://127.0.0.1:8016";
assert.match(baseURL, /^http:\/\/127\.0\.0\.1:801[56]$/);
for (const engine of [firefox, webkit]) {
  if (process.argv[2] && process.argv[2] !== engine.name()) continue;
  const browser = await engine.launch({ headless: true });
  try {
    const errors = [];
    const page = await browser.newPage({
      baseURL,
      viewport: { width: 390, height: 844 },
      reducedMotion: "no-preference",
    });
    page.setDefaultTimeout(45000);
    page.on("pageerror", (err) => errors.push(err.message));
    // Observe the page's native network behavior, including cached navigation.
    page.on("request", (request) => {
      if (!request.url().startsWith(baseURL + "/"))
        errors.push("Unexpected external request");
    });
    for (const [route, selector] of Object.entries({
      Home: ".slidebar",
      About: ".about-staff",
      Programs: ".levels",
      Notices: ".story",
      Gallery: ".album",
      Contact: "form",
      Admissions: "[name=parent_name]",
      Admin: "input[name=token]",
    })) {
      console.log(engine.name(), route);
      await page.goto("/#" + route, {
        waitUntil: "commit",
        timeout: 60000,
      });
      await page.locator(selector).first().waitFor();
      for (const width of [390, 1264]) {
        await page.setViewportSize({ width, height: 844 });
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth - innerWidth,
          ),
          0,
          engine.name() + " " + route + " " + width,
        );
      }
      if (route === "Home") {
        await page.locator(".photo img.leaving").waitFor({ state: "attached" });
        await page.getByRole("button", { name: "Pause slideshow" }).click();
        await page.getByRole("button", { name: "Next photo" }).click();
        await page
          .locator('.photo img[aria-hidden="false"]')
          .evaluate((image) => image.decode());
      }
      if (route === "Contact")
        assert.equal(await page.locator("[name=website]").isVisible(), false);
    }
    await page.locator(".lang").click();
    await page.locator('html[lang="ne"]').waitFor();
    await page.goto("/#Home", { waitUntil: "commit" });
    await page.locator(".slidebar").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      browser.version(),
      "desktop, mobile, language and slideshow passed",
    );
  } finally {
    await browser.close();
  }
}
