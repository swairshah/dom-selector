import puppeteer from "puppeteer";
import { describe, test, expect } from "bun:test";
import path from "path";

const EXTENSION_PATH = path.resolve(__dirname, "..", "dist");
describe("DOM-Selector E2E", () => {
  test("should open the extension", async () => {
    // NOTE: We are running in headless mode because there is no display server in the environment.
    // The new headless mode supports extensions.
    const browser = await puppeteer.launch({
      headless: "new" as any,
      args: [
        `--disable-extensions-except=${EXTENSION_PATH}`,
        `--load-extension=${EXTENSION_PATH}`,
      ],
    });
    const page = await browser.newPage();
    await page.goto("https://www.google.com");

    const serviceWorkerTarget = await browser.waitForTarget(
      (target) => target.type() === "service_worker"
    );
    expect(serviceWorkerTarget).toBeDefined();
    expect(serviceWorkerTarget.url()).not.toBeNull();

    await browser.close();
  });
});
