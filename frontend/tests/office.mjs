// Run on a separate loopback test database. All form entries are synthetic.
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const baseURL = process.env.SCHOOL_TEST_URL;
assert.match(baseURL || "", /^http:\/\/127\.0\.0\.1:8016$/);
const browser = await chromium.launch({
  channel: process.env.SCHOOL_BROWSER || "chrome",
});
const page = await browser.newPage({
  baseURL,
  viewport: { width: 1280, height: 910 },
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("dialog", (dialog) => dialog.accept());
page.setDefaultTimeout(12500);
await page.route("**/*", (route) =>
  route
    .request()
    .url()
    .startsWith(baseURL + "/")
    ? route.continue()
    : route.abort(),
);
const button = (name) => page.getByRole("button", { name, exact: true });
const field = (name) => page.locator('[name="' + name + '"]');
const open = async (tab, s) => {
  await button(tab).click();
  await page.locator(s).first().waitFor();
  await page.waitForTimeout(150);
};
const shot = async (name) => {
  if (process.env.SCHOOL_CAPTURE === "1")
    await page.screenshot({ path: "docs/images/" + name + ".png" });
};
async function fits(name) {
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 910 });
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    assert.equal(extra, 0, name + " overflow at " + width);
  }
  console.log(name, "responsive");
}
const title = "School grounds · photo review";
const account = "review-" + randomUUID() + "@example.org",
  password = randomUUID();
try {
  await page.goto("/#Admissions");
  await field("name").fill("Sample student");
  await field("parent_name").fill("Sample guardian");
  await field("grade").selectOption("6");
  await field("contact").fill("9800000000");
  await field("email").fill("sample@example.org");
  await field("message").fill("Which documents should I bring for Grade 6?");
  await button("Submit").click();
  await page.getByText(/Received\. Your submission/).waitFor();
  await page.goto("/admin");
  await field("token").fill(readFileSync(".local/admin.key", "utf8").trim());
  await button("Sign in").click();
  await page.locator(".metric-list").waitFor();
  await fits("Dashboard");
  await shot("dashboard");
  await page.reload();
  await page.locator(".metric-list").waitFor();
  await open("Inbox", ".inbox-grid");
  await fits("Inbox");
  await shot("inbox");
  await field("note").fill("Call the family in the morning.");
  await field("status").selectOption("seen");
  await button("Save review").click();
  await page.getByText("Changes saved.").waitFor();
  await field("body").fill("Review only");
  await button("Send reply").click();
  await page.getByText(/No message was sent/).waitFor();
  await button("Move to bin").click();
  await page
    .getByText(/Moved to the bin/)
    .first()
    .waitFor();
  await open("Content", "#editor");
  await field("title").fill(title);
  await field("body").fill(
    "Please check the chosen photos before publication.",
  );
  await field("status").selectOption("draft");
  await button("Preview").click();
  await page.locator(".draft").waitFor();
  await fits("Content");
  await shot("content");
  await button("Save").click();
  await page.getByText("Changes saved.").waitFor();
  const entry = page.locator("article").filter({ hasText: title }).first();
  await entry.getByText("Delete", { exact: true }).click();
  await page
    .getByText(/Moved to the bin/)
    .first()
    .waitFor();
  await open("Bin", "article.desk-heading");
  await fits("Bin");
  await entry.getByText("Restore").click();
  await page.getByText("Changes saved.").waitFor();
  await open("Content", "#editor");
  await entry.getByText("Delete", { exact: true }).click();
  await page
    .getByText(/Moved to the bin/)
    .first()
    .waitFor();
  await open("Activity", ".audit-line");
  await fits("Activity");
  await open("Settings", "input[name=site_title]");
  await fits("Settings");
  await button("Add school phone").click();
  await field("section").waitFor();
  assert.equal(await field("section").inputValue(), "School phone");
  await open("Users", "form input[name=password]");
  await fits("Accounts");
  await field("name").fill("Example editor");
  await field("email").fill(account);
  await field("password").fill(password);
  await button("Save account").click();
  await page.getByText("Changes saved.").waitFor();
  await button("Sign out").click();
  await button("Use staff email").click();
  await field("email").fill(account);
  await field("token").fill(password);
  await button("Sign in").click();
  await page.locator(".metric-list").waitFor();
  assert.equal(await button("Users").count(), 0);
  assert.equal(await button("Settings").count(), 0);
  await button("Sign out").click();
  await field("token").waitFor();
  assert.equal((await page.request.get("/api/admin/stats")).status(), 401);
  assert.deepEqual(errors, []);
  console.log("Staff workflows passed");
} finally {
  await browser.close();
}
