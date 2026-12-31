import AxeBuilder from '@axe-core/playwright';
import { type APIRequestContext, expect, type Page, test } from '@playwright/test';

import { compareCodeUnits } from '../src/lib/compare-code-units.ts';
import type { PageEntry, View } from './check.types.ts';
import { PAGES, seoFor } from './pages.ts';

const WIDTHS = [390, 1440];
const SCHEMES = ['light', 'dark'] as const;
const CANONICAL_HOST = 'https://www.a11ign.com';

const metaContent = (page: Page, name: string) =>
	page.evaluate((n) => document.querySelector(`meta[name="${n}"], meta[property="${n}"]`)?.getAttribute('content') ?? null, name);

/** Every page, at both widths, in both colour schemes: 17 pages x 2 x 2 = 68 views. */
const VIEWS = WIDTHS.flatMap((width) => SCHEMES.map((scheme) => ({ width, scheme })));

for (const entry of PAGES) {
	for (const view of VIEWS) describeView(entry, view);
}

function describeView(entry: PageEntry, { width, scheme }: View) {
	test.describe(`${entry.path} · ${width} · ${scheme}`, () => {
		test.use({ viewport: { width, height: 900 }, colorScheme: scheme });
		test.beforeEach(async ({ page }) => {
			const response = await page.goto(entry.path);
			expect(response?.status()).toBe('notFound' in entry ? 404 : 200);
		});

		test('has no axe-core violations against WCAG 2.2 AA', async ({ page }) => {
			const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
			expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
		});

		test('has one h1, no skipped heading level, no sideways scroll and alt text on every image', async ({ page }) => {
			const levels = await page.$$eval('h1, h2, h3, h4, h5, h6', (els) => els.map((element) => Number(element.tagName[1])));
			expect(levels.filter((level) => level === 1)).toHaveLength(1);
			for (const [i, level] of levels.entries()) {
				if (i > 0) expect(level, `h${level} follows h${levels[i - 1]}`).toBeLessThanOrEqual(levels[i - 1] + 1);
			}
			const { scrollWidth, clientWidth } = await page.evaluate(() => ({
				scrollWidth: document.documentElement.scrollWidth,
				clientWidth: document.documentElement.clientWidth,
			}));
			expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
			expect(await page.$$eval('img', (imgs) => imgs.filter((img) => !img.hasAttribute('alt')).length)).toBe(0);
		});

		test('links to pages and assets that exist', async ({ page, request }) => {
			const own = page.url().split('#', 1)[0];
			const targets = await page.$$eval('a[href], img[src], link[href][rel~="stylesheet"], link[rel~="icon"]', (els) =>
				els.map((element) => (element as HTMLAnchorElement).href || (element as HTMLImageElement).src).filter((url) => url.startsWith(location.origin)),
			);
			const urls = new Set(targets.map((t) => t.split('#', 1)[0]).filter((t) => !isOwnMissingAddress(entry, t, own)));
			for (const url of urls) await expectFound(request, url);
		});

		test('has the title, description, canonical and share tags it should', async ({ page }) => {
			await expectHead(page, entry);
			await expectShareTags(page);
		});

		test('carries JSON-LD that parses and has the agreed types', async ({ page }) => {
			const blocks = await page.$$eval('script[type="application/ld+json"]', (els) => els.map((element) => JSON.parse(element.textContent ?? '')));
			expect(blocks.map((block) => block['@type']).toSorted(compareCodeUnits)).toEqual([...entry.ld].toSorted(compareCodeUnits));
		});
	});
}

/**
 * The 404 page's own address, reached by its skip link, is the one address that answers 404.
 * @param entry the page under test
 * @param target an address the page links to
 * @param own the address of the page under test
 */
function isOwnMissingAddress(entry: PageEntry, target: string, own: string) {
	return 'notFound' in entry && target === own;
}

async function expectFound(request: APIRequestContext, url: string) {
	const response = await request.get(url);
	expect(response.status(), url).toBe(200);
}

async function expectHead(page: Page, entry: PageEntry) {
	if ('notFound' in entry) await expectNotFoundHead(page);
	else if ('hidden' in entry) await expectHiddenHead(page, entry.path);
	else await expectListedHead(page, entry.path);
}

async function expectNotFoundHead(page: Page) {
	await expect(page).toHaveTitle('Page not found');
	expect(await metaContent(page, 'robots')).toBe('noindex');
}

async function expectHiddenHead(page: Page, path: string) {
	await expectTitleAndDescription(page, path);
	expect(await metaContent(page, 'robots')).toBe('noindex');
	await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
}

async function expectTitleAndDescription(page: Page, path: string) {
	const seo = seoFor(path);
	await expect(page).toHaveTitle(seo.title);
	expect(await metaContent(page, 'description')).toBe(seo.description);
}

async function expectListedHead(page: Page, path: string) {
	await expectTitleAndDescription(page, path);
	expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe(`${CANONICAL_HOST}${path}`);
	expect(await metaContent(page, 'og:url')).toBe(`${CANONICAL_HOST}${path}`);
	expect(await metaContent(page, 'robots')).toBeNull();
}

async function expectShareTags(page: Page) {
	expect(await metaContent(page, 'og:image')).toBe(`${CANONICAL_HOST}/a11ign-share-card.png`);
	expect(await metaContent(page, 'og:image:alt')).toBe('a11ign: test accessibility the way a screen reader user hears it');
	expect(await metaContent(page, 'twitter:card')).toBe('summary_large_image');
	expect(await metaContent(page, 'og:title')).toBe(await page.title());
}
