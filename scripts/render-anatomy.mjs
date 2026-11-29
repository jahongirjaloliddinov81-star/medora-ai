// Renders static images of the real anatomy model for the landing and sign-in pages.
// Usage: start the app (npm run build && npm start), then: node scripts/render-anatomy.mjs [baseUrl]
// Requires Google Chrome (Playwright channel "chrome").
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:3000";
const out = "public/images/anatomy";
const shots = [
  { file: "body-front", layer: "Body", view: "Front" },
  { file: "body-back", layer: "Body", view: "Back" },
  { file: "body-muscles", layer: "Muscles", view: "Front" },
  { file: "body-organs", layer: "Organs", view: "Front" },
];

const browser = await chromium.launch({ channel: "chrome" });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 })).newPage();
await page.goto(`${base}/onboarding`, { waitUntil: "networkidle" });
await page.getByRole("button", { name: /sample data/i }).click();
await page.waitForURL("**/dashboard");
await page.goto(`${base}/symptoms`, { waitUntil: "networkidle" });
await page.waitForFunction(() => !document.body.innerText.includes("Loading anatomy"), null, { timeout: 120000 });
await page.waitForTimeout(1500);

for (const s of shots) {
  await page.getByRole("button", { name: s.layer, exact: true }).click();
  await page.getByRole("button", { name: s.view, exact: true }).first().click();
  await page.mouse.move(2, 2);
  await page.waitForTimeout(1800);
  const style = await page.addStyleTag({ content: "*{background:transparent!important;border-color:transparent!important;box-shadow:none!important}[data-anatomy-overlay]{display:none!important}" });
  await page.locator("canvas").first().screenshot({ path: `${out}/${s.file}.png`, omitBackground: true });
  await style.evaluate((n) => n.remove());
  console.log("rendered", s.file);
}
await browser.close();
