/** Remakes public/a11ign-share-card.png (2400x1260) from scripts/share-card/index.html, with the fonts the site already ships. */
import { fileURLToPath } from 'node:url';

import { type Browser, chromium } from '@playwright/test';

const source = fileURLToPath(new URL('share-card/index.html', import.meta.url));
const target = fileURLToPath(new URL('../public/a11ign-share-card.png', import.meta.url));

const browser = await chromium.launch();
try {
	await photograph(browser);
} finally {
	await browser.close();
}

async function photograph(open: Browser) {
	const page = await open.newPage({ viewport: { width: 2400, height: 1260 }, deviceScaleFactor: 1 });
	await page.goto(`file://${source}`);
	await page.evaluate(() => document.fonts.ready);
	await page.screenshot({ path: target, clip: { x: 0, y: 0, width: 2400, height: 1260 } });
	console.log(`wrote ${target}`);
}
