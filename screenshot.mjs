import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

mkdirSync("docs", { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

const BASE_URL = "http://localhost:4200";

// SCREENSHOT PRODUTOS
await page.goto(`${BASE_URL}/products`, { waitUntil: "networkidle" });
await page.screenshot({ path: `docs/products.png`, fullPage: true });

// SCREENSHOT DASHBOARD
await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle" });
await page.screenshot({ path: `docs/dashboard.png`, fullPage: true });

// SCREENSHOT PDV
await page.goto(`${BASE_URL}/pdv`, { waitUntil: "networkidle" });
await page.locator('button:has-text("Est:")').first().click();
await page.screenshot({ path: `docs/pdv.png`, fullPage: true });
//  SCREENSHOT CUPOM FISCAL
await page.click('button:has-text("Finalizar Venda")');
await page.waitForSelector("text=DANFE NFC-e");
await page.screenshot({ path: "docs/danfe-nfce.png" });
