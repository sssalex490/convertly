import { expect, test } from "@playwright/test";
import { TOOLS } from "../../src/lib/tools/meta";

test("landing page communicates the privacy promise and links to tools", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Convert and compress files");
  await expect(page.getByText(/never leave your device/i).first()).toBeVisible();
  await page.getByRole("link", { name: /Browse tools/ }).click();
  await expect(page).toHaveURL(/\/tools$/);
  await expect(page.getByRole("heading", { name: "Not supported" })).toBeVisible();
});

test("every tool page renders with a workspace and good metadata", async ({ page }) => {
  for (const tool of TOOLS) {
    const response = await page.goto(`/tools/${tool.slug}`);
    expect(response?.status(), tool.slug).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(tool.name);
    await expect(page.getByRole("button", { name: "Choose files" })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/tools/${tool.slug}$`));
  }
});

test("content pages exist", async ({ page }) => {
  for (const path of ["/faq", "/privacy", "/terms", "/contribute", "/settings"]) {
    expect((await page.goto(path))?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  expect((await page.goto("/nope"))?.status()).toBe(404);
});

test("SEO files are served", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(await robots.text()).toContain("Sitemap:");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/tools/pdf-merge");
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
  expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok(), icon.src).toBe(true);
  expect((await request.get("/opengraph-image")).ok()).toBe(true);
});

test("security headers restrict network access", async ({ request }) => {
  const res = await request.get("/");
  const csp = res.headers()["content-security-policy"];
  expect(csp).toContain("connect-src 'self'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(res.headers()["x-content-type-options"]).toBe("nosniff");
});

test("theme can be switched and persists", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("radio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("radio", { name: "Light" }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});

test("works offline after the first visit (service worker)", async ({ page, context }) => {
  await page.goto("/tools/pdf-merge");
  await page.evaluate(() => navigator.serviceWorker.ready);
  // Reload so the page is controlled by the worker and its assets are cached.
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Merge PDF");
  await context.setOffline(false);
});

test("service worker never caches user files or blobs", async ({ page }) => {
  await page.goto("/tools/image-converter");
  await page.evaluate(() => navigator.serviceWorker.ready);
  const keys = await page.evaluate(async () => {
    const out: string[] = [];
    for (const name of await caches.keys()) {
      for (const req of await (await caches.open(name)).keys()) out.push(req.url);
    }
    return out;
  });
  expect(keys.some((u) => u.startsWith("blob:") || /sample\.png/.test(u))).toBe(false);
});

test("@mobile layout has no horizontal overflow and a usable menu", async ({ page }) => {
  for (const path of ["/", "/tools", "/tools/image-converter", "/faq"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("navigation", { name: "Mobile" }).getByRole("link", { name: "Tools" }).click();
  await expect(page).toHaveURL(/\/tools$/);
});
