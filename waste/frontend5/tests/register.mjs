import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const baseURL = process.env.SCHOOL_TEST_URL;
assert.equal(baseURL, "http://127.0.0.1:8016");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 1366, height: 800 },
  });
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (r) =>
    r
      .request()
      .url()
      .startsWith(baseURL + "/")
      ? r.continue()
      : r.abort(),
  );
  for (const role of ["Admin", "Teacher", "Student", "Parent"]) {
    const email = randomUUID() + "@example.org",
      password = randomUUID();
    const saved = await page.request.post("/api/admin/users", {
      headers: { Authorization: "Bearer " + process.env.ADMIN_KEY },
      data: {
        email,
        password,
        name: "Browser " + role,
        role: role.toLowerCase(),
      },
    });
    assert.equal(saved.status(), 201);
    await page.goto("/#Admin/" + role);
    await page.locator("[name=email]").first().fill(email);
    await page.locator("[name=token]").fill(password);
    await page.locator(".login-submit").click();
    await page.locator("[name=new_password]").fill(randomUUID());
    await page.locator(".login-submit").click();
    const target = {
      Admin: ".rail-links",
      Teacher: ".academic",
      Student: ".pupil-metrics",
      Parent: ".family-empty",
    }[role];
    await page.locator(target).first().waitFor();
    if (role === "Admin") {
      await page
        .getByRole("button", { name: "Academics", exact: true })
        .click();
      const yearField=page.locator(".academic input[name=label]");
      await yearField.waitFor({state:"attached"});
      if(!await yearField.isVisible()) await page.getByText("Academic years and classes",{exact:true}).click();
      await page.locator(".academic input[name=label]").fill("Browser test");
      await page.getByText("Activate year", { exact: true }).click();
      await page.getByText("Current year · Browser test").waitFor();
    }
    console.log(role, "first sign-in passed");
    await page.request.post("/api/auth/logout");
    await page.goto("about:blank");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
