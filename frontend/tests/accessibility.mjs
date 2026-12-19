import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";

const baseURL = process.env.SCHOOL_TEST_URL || "http://127.0.0.1:8016";
assert.match(baseURL, /^http:\/\/127\.0\.0\.1:801[56]$/);
const axe = ".local/qa/node_modules/axe-core/axe.min.js";
assert.ok(existsSync(axe), "Install axe-core into .local/qa first");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 360, height: 800 },
    reducedMotion: "reduce",
  });
  await page.addInitScript({ path: axe });
  await page.route("**/*", (r) =>
    r
      .request()
      .url()
      .startsWith(baseURL + "/")
      ? r.continue()
      : r.abort(),
  );
  const issues = [];
  const pages = [
    "Home",
    "About",
    "Programs",
    "News",
    "Notices",
    "Gallery",
    "Downloads",
    "Admissions",
    "Contact",
    "Alumni",
    "Clubs",
    "Calendar",
    "Admin",
    "Social-share",
    "Results",
    "Routines",
  ];
  async function audit(label) {
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(350);
    const violations = await page.evaluate(async () => {
      const report = await window.axe.run(document, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
      });
      return report.violations.map((v) => [
        v.id,
        v.nodes.slice(0, 2).map((n) => n.target),
      ]);
    });
    if (violations.length) issues.push([label, violations]);
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
      0,
      label,
    );
  }
  for (const name of pages) {
    await page.goto("/#" + name);
    await page.waitForSelector("main");
    await audit(name);
    if (name === "Home") {
      await page.locator(".burger").focus();
      await page.keyboard.press("Enter");
      await page.locator("#navigation.open").waitFor();
      await audit("Menu");
      await page.keyboard.press("Escape");
      assert.ok(
        await page
          .locator(".burger")
          .evaluate((e) => e === document.activeElement),
      );
    }
  }
  await page.goto("/docs");
  await page.locator(".opblock").first().waitFor();
  await audit("API reference");
  console.log(
    "Automated accessibility checks",
    pages.length + 2,
    JSON.stringify(issues),
  );
  assert.equal(issues.length, 0);
} finally {
  await browser.close();
}
