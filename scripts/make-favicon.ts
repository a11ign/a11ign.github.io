/** Regenerates public/favicon.ico from public/favicon.svg (the a11ign mark on white): PNG frames packed into an .ico. */
import { readFileSync, writeFileSync } from 'node:fs';

import { chromium, type Page } from '@playwright/test';

const sizes = [16, 32, 48];
const svg = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
const frames: Buffer[] = [];
for (const size of sizes) frames.push(await renderFrame(page, size));
await browser.close();

const header = Buffer.alloc(6);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(frames.length, 4);
writeFileSync(new URL('../public/favicon.ico', import.meta.url), Buffer.concat([header, ...iconDirectory(frames), ...frames]));

async function renderFrame(tab: Page, size: number) {
	await tab.setViewportSize({ width: size, height: size });
	await tab.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
	return tab.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
}

function iconDirectory(images: Buffer[]) {
	let offset = 6 + 16 * images.length;
	return images.map((png, index) => {
		const entry = iconEntry(sizes[index], png.length, offset);
		offset += png.length;
		return entry;
	});
}

function iconEntry(size: number, length: number, offset: number) {
	const entry = Buffer.alloc(16);
	entry[0] = size;
	entry[1] = size;
	entry.writeUInt16LE(1, 4);
	entry.writeUInt16LE(32, 6);
	entry.writeUInt32LE(length, 8);
	entry.writeUInt32LE(offset, 12);
	return entry;
}
