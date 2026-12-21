// Requires the reversible demo seed. No user data is changed.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const baseURL = process.env.SCHOOL_TEST_URL || "http://127.0.0.1:8016";
for (const channel of ["chrome", "msedge"]) {
  const browser = await chromium.launch({ channel, headless: true });
  try {
    const errors = [];
    const page = await browser.newPage({
      baseURL,
      viewport: { width: 1264, height: 585 },
    });
    await page.route("**/*", (r) =>
      r
        .request()
        .url()
        .startsWith(baseURL + "/")
        ? r.continue()
        : r.abort(),
    );
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(12000);
    async function shot(name) {
      if (channel === "chrome")
        await page.screenshot({ path: ".local/phase2-" + name + ".png" });
    }
    async function open(route, locator) {
      await page.goto("/#" + route, { waitUntil: "domcontentloaded" });
      await page.locator(locator).first().waitFor();
      await page.waitForTimeout(250);
    }
    async function fits() {
      const w = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      assert.equal(w, 0, page.url() + " overflow");
    }
    await open("Home", ".slidebar");
    await shot("home");
    const photo = page.locator('.photo img[aria-hidden="false"]');
    const bounds = await page.evaluate(() =>
      Object.fromEntries(
        [".hero", ".photo img", ".actions", ".quick"].map((s) => [
          s,
          Math.ceil(document.querySelector(s).getBoundingClientRect().bottom),
        ]),
      ),
    );
    console.log(channel, bounds);
    assert.ok(bounds[".quick"] <= 585);
    assert.equal(
      await photo.evaluate((el) => getComputedStyle(el).objectFit),
      "cover",
    );
    assert.ok(Math.abs((await photo.boundingBox()).height - 436) < 2);
    const firstPhoto = await photo.getAttribute("src");
    await page.locator(".photo img.leaving").waitFor({ state: "attached" });
    assert.notEqual(await photo.getAttribute("src"), firstPhoto);
    await page.getByRole("button", { name: "Pause slideshow" }).click();
    await page.getByRole("button", { name: "Previous photo" }).click();
    assert.equal(await photo.getAttribute("src"), firstPhoto);
    await page.getByRole("button", { name: "Next photo" }).click();
    await photo.evaluate((el) => el.decode());
    assert.notEqual(await photo.getAttribute("src"), firstPhoto);
    await page.getByRole("button", { name: "Play slideshow" }).click();
    for (const [route, selector] of Object.entries({
      Notices: ".story",
      News: ".news-story",
      Gallery: ".album",
      Downloads: ".file-row",
      Results: ".story",
      Routines: ".story",
    })) {
      await open(route, selector);
      await shot(route);
      const transferred = await page.evaluate(() =>
        performance
          .getEntriesByType("resource")
          .filter((x) => x.name.startsWith(location.origin))
          .reduce((sum, x) => sum + x.encodedBodySize, 0),
      );
      console.log(route, transferred);
      for (const width of [320, 390, 768, 1152, 1264]) {
        await page.setViewportSize({ width, height: width < 800 ? 790 : 585 });
        await fits();
      }
    }
    await open("Notices", ".story");
    await page.getByRole("button", { name: "Exam", exact: true }).click();
    await page
      .locator(".story")
      .filter({ hasText: "Second term" })
      .first()
      .waitFor();
    await page.waitForFunction(
      () => document.querySelectorAll(".story").length === 1,
    );
    await page.getByRole("button", { name: "Reset" }).click();
    await page.locator('input[type="search"]').fill("पठन");
    await page
      .locator(".story")
      .filter({ hasText: "Winter reading" })
      .waitFor();
    await page.waitForFunction(
      () => document.querySelectorAll(".story").length === 1,
    );
    await page.locator(".story h2 a").click();
    await page.locator(".reading").waitFor();
    await page.getByRole("button", { name: "Share" }).click();
    assert.equal(await page.locator(".share-options a").count(), 7);
    await page.getByRole("button", { name: "Preview" }).click();
    await page.waitForFunction(
      () => document.querySelector("canvas")?.height > 500,
    );
    await page.waitForTimeout(850);
    await shot("pdf");
    const ink = await page
      .locator("canvas")
      .evaluate((c) =>
        Array.from(c.getContext("2d").getImageData(100, 120, 1, 1).data),
      );
    assert.ok(ink[0] < 90 && ink[3] === 255);
    const [dl] = await Promise.all([
      page.waitForEvent("download"),
      page.locator("dialog a[download]").click(),
    ]);
    assert.equal(dl.suggestedFilename(), "demo-reading-log.pdf");
    await page.keyboard.press("Escape");
    await open("Gallery", ".album");
    await page.setViewportSize({ width: 390, height: 810 });
    await page
      .locator(".album")
      .filter({ hasText: "Campus life" })
      .getByRole("button")
      .click();
    await page.keyboard.press("ArrowRight");
    await page.getByText("2 / 2", { exact: true }).waitFor();
    await page.locator(".lightbox img").evaluate((el) => el.decode());
    await shot("gallery-mobile");
    await page.keyboard.press("Escape");
    await page.locator(".lang").click();
    await page.locator("html[lang=ne]").waitFor();
    await page.locator(".album").first().waitFor();
    await fits();
    await open("Notices", ".story");
    await fits();
    await shot("nepali");
    assert.deepEqual(errors, []);
    console.log(channel, "phase 2 passed");
  } finally {
    await browser.close();
  }
}
