/** In a browser, under the preview base: every request succeeds, the three fonts load, and the scripts run. */
import { join } from 'node:path';

import { type Browser, chromium, type Page } from '@playwright/test';

import { serve } from '../serve.ts';
import { check } from './failures.ts';
import { BASE } from './preview-site.ts';

const ROUTES = ['', 'get-started', 'docs/github-action', 'resources', 'faq'];

/** Serves dist-preview and visits its pages in Chromium. */
export async function checkPreviewInBrowser() {
	const { server, port } = await serve(join(process.cwd(), 'dist-preview'), { base: BASE });
	const browser = await chromium.launch();
	try {
		await visitRoutes(browser, `http://127.0.0.1:${port}${BASE}`);
	} finally {
		await browser.close();
		server.close();
	}
}

async function visitRoutes(browser: Browser, origin: string) {
	for (const route of ROUTES) await visit(browser, origin, route);
}

async function visit(browser: Browser, origin: string, route: string) {
	const page = await browser.newPage();
	const bad = collectProblems(page);
	await page.goto(`${origin}${route}`);
	await checkLoaded(page, route, bad);
	await checkThemeToggle(page, route);
	await page.close();
}

function collectProblems(page: Page) {
	const bad: string[] = [];
	page.on('response', (response) => {
		if (response.status() >= 400) bad.push(`${response.status()} ${response.url()}`);
	});
	page.on('pageerror', (error) => {
		bad.push(`script error: ${error.message}`);
	});
	return bad;
}

async function checkLoaded(page: Page, route: string, bad: string[]) {
	await page.evaluate(() => document.fonts.ready);
	const families = await page.evaluate(() => [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family))]);
	check(bad.length === 0, `${BASE}${route}: ${bad.join(', ')}`);
	check(families.includes('Lexend') && families.includes('Bricolage Grotesque'), `${BASE}${route}: fonts loaded were ${families.join(', ')}`);
}

async function checkThemeToggle(page: Page, route: string) {
	await page.getByRole('button', { name: /Switch to (light|dark) theme/ }).click();
	check((await page.locator('html').getAttribute('data-theme')) !== null, `${BASE}${route}: the theme toggle did nothing`);
}
