import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

const baseURL = process.env.SCHOOL_TEST_URL || "http://127.0.0.1:8016";
const headers = {
  Authorization:
    "Bearer " +
    readFileSync(
      new URL("../../.local/admin.key", import.meta.url),
      "utf8",
    ).trim(),
};
const tag = "Local test " + randomUUID();
const date = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Kathmandu",
}).format(new Date());
for (const channel of ["chrome", "msedge"]) {
  const browser = await chromium.launch({ channel, headless: true });
  const page = await browser.newPage({ baseURL });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(8000);
  // Never transmit test data to third-party pages.
  await page.route("**/*", (route) =>
    route
      .request()
      .url()
      .startsWith(baseURL + "/")
      ? route.continue()
      : route.abort(),
  );
  const req = page.request;
  try {
    const invalid = await req.post("/api/posts", {
      headers,
      data: { title: tag, section: "Event" },
    });
    assert.equal(invalid.status(), 422);
    await page.goto("/#Admin");
    await page.locator('[name="token"]').fill(headers.Authorization.slice(7));
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.getByRole("button", { name: "Content", exact: true }).click();
    await page.locator('select[name="section"]').selectOption("Event");
    await page.locator('[name="event_date"]').fill(date);
    await page.locator('[name="title"]').fill(tag);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.getByText("Changes saved.").waitFor();
    await page.getByRole("link", {name:"View website"}).click();
    await page.getByText(tag, { exact: true }).waitFor();
    for (const width of [320, 390, 768, 1024, 1152, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      for (const path of ["Home", "About", "Programs", "Calendar", "Contact"]) {
        await page.goto("/#" + path, { waitUntil: "domcontentloaded" });
        await page.waitForFunction(
          (path) => document.title.startsWith(path + " |"),
          { About: "About us", Programs: "Academics" }[path] || path,
        );
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        assert.equal(overflow, 0, channel + " " + width + " " + path);
        if (path === "Calendar") {
          await page.getByText(tag, { exact: true }).waitFor();
          await page.getByRole("button", { name: "Exam", exact: true }).click();
          assert.equal(await page.getByText(tag, { exact: true }).count(), 0);
          await page.getByRole("button", { name: "Next month" }).click();
          await page.getByRole("button", { name: "Previous month" }).click();
        }
        if (width === 390 && path === "About") {
          await page.locator(".burger").click();
          await page.locator("nav").getByText("Academics").click();
          await page.locator(".streams").waitFor();
        }
      }
      console.log(channel, width, "passed");
    }
    await page.locator('[name="name"]').fill(tag);
    await page.locator('[name="contact"]').fill("school@example.org");
    await page.locator("textarea").fill("Local form test");
    await page.getByText("Submit", { exact: true }).click();
    await page.getByText(/Received\. Your submission/).waitFor();
    for (const section of [
      "Principal message",
      "Vision",
      "Mission",
      "Welcome",
      "Staff",
      "Committee",
      "Calendar PDF",
    ]) {
      const res = await req.post("/api/posts", {
        headers,
        data: {
          title: tag,
          section,
          body: "Approved test " + section,
          link:
            section === "Calendar PDF" ? "https://example.org/test.pdf" : null,
        },
      });
      assert.equal(res.status(), 201);
    }
    await page.goto("/#About", { waitUntil: "domcontentloaded" });
    await page.getByText("Approved test Principal message").waitFor();
    assert.equal(await page.getByText("Draft for school review").count(), 0);
    await page.goto("/#Programs");
    await page.locator('a[href="https://example.org/test.pdf"]').waitFor();
    await page.goto("/#Home");
    await page.getByText("Approved test Welcome").waitFor();
    await page.setViewportSize({ width: 1280, height: 850 });
    await page.screenshot({ path: ".local/home-" + channel + ".png" });
    await page.locator(".lang").click();
    await page.locator("html[lang=ne]").waitFor();
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 830 });
      for (const path of ["Home", "About", "Programs", "Contact"]) {
        await page.goto("/#" + path);
        await page.waitForFunction(
          (path) =>
            location.hash === "#" + path && document.querySelector("main"),
          path,
        );
        await page.waitForTimeout(100);
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth - innerWidth,
          ),
          0,
          "Nepali " + path + " " + width,
        );
      }
    }
    console.log(channel, "Nepali passed");
    assert.deepEqual(errors, []);
  } finally {
    for (const path of ["posts", "submissions"]) {
      const rows = await (await req.get("/api/" + path, { headers })).json();
      for (const item of rows.filter((row) => (row.name || row.title) === tag))
        assert.ok(
          (await req.delete("/api/" + path + "/" + item.id, { headers })).ok(),
        );
    }
    await browser.close();
  }
}
