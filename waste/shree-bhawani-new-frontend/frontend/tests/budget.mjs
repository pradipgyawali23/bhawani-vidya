// Fresh Chrome contexts, no PDF reader or maps requested until user interaction.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const baseURL = process.env.SCHOOL_TEST_URL || "http://127.0.0.1:8016";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const [route, selector] of Object.entries({
    Home: ".slidebar",
    About: ".boards",
    Programs: ".levels",
    Admissions: ".admission-links",
    Notices: ".story",
    News: ".news-story",
    Gallery: ".album",
    Downloads: ".file-row",
    Contact: "form",
    Calendar: ".calendar",
  })) {
    const page = await browser.newPage({
      baseURL,
      viewport: { width: 390, height: 818 },
      deviceScaleFactor: 2,
      isMobile: true,
    });
    await page.goto("/#" + route, { waitUntil: "domcontentloaded" });
    await page.locator(selector).first().waitFor();
    await page.waitForLoadState("networkidle");
    const result = await page.evaluate(() => {
      const requests = [
        ...performance.getEntriesByType("resource"),
        ...performance.getEntriesByType("navigation"),
      ];
      return {
        bytes: requests.reduce((n, x) => n + x.encodedBodySize, 0),
        reader: requests.some(
          (x) => x.name.includes("pdf.worker") || x.name.includes("PdfPreview"),
        ),
        outside: requests.filter((x) => !x.name.startsWith(location.origin))
          .length,
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    });
    console.log(route, result);
    assert.ok(result.bytes > 0 && result.bytes < 1000000);
    assert.equal(result.reader, false);
    assert.equal(result.outside, 0);
    assert.equal(result.overflow, 0);
    if (route === "Home")
      await page.screenshot({ path: ".local/mobile-home.png", scale: "css" });
    await page.close();
  }
} finally {
  await browser.close();
}
