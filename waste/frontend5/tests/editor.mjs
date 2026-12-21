// Verify the upload editor without exposing the test album to visitors.
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({
  baseURL: process.env.SCHOOL_TEST_URL || "http://127.0.0.1:8016",
});
const key = readFileSync(".local/admin.key", "utf8").trim();
const headers = { Authorization: "Bearer " + key };
const title = "Editor draft " + randomUUID();
page.setDefaultTimeout(13000);
try {
  await page.goto("/#Admin");
  await page.locator('[name="token"]').fill(key);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Content", exact: true }).click();
  await page.locator('select[name="section"]').selectOption("Gallery");
  await page.locator('input[name="title"]').fill(title);
  await page
    .locator('input[type="file"]')
    .setInputFiles([
      "frontend/public/logo.png",
      "frontend/public/assembly.png",
    ]);
  await page.getByLabel("Alternative text").nth(0).fill("School emblem");
  await page.getByLabel("Alternative text").nth(1).fill("Assembly");
  await page.getByRole("button", { name: /Move up assembly/ }).click();
  await page.locator('select[name="status"]').selectOption("draft");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByText("Changes saved.").waitFor();
  const row = page.locator("article").filter({ hasText: title });
  await row.getByText("Edit").click();
  assert.equal(
    await page.getByLabel("Alternative text").first().inputValue(),
    "Assembly",
  );
  await page
    .locator(".file-editor img")
    .first()
    .evaluate((el) => el.decode());
  const result = await (
    await page.request.get("/api/albums", { params: { q: title } })
  ).json();
  assert.equal(result.total, 0);
  console.log("Draft album upload, reordering and protected thumbnail passed");
} finally {
  const saved = await (
    await page.request.get("/api/admin/posts", { headers })
  ).json();
  for (const record of saved.items.filter((r) => r.title === title)) {
    assert.ok(
      (await page.request.delete("/api/posts/" + record.id, { headers })).ok(),
    );
  }
  await browser.close();
}
