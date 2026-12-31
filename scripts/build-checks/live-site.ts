/** Checks on dist/, the site as it is built for the live domain. */
import { readFileSync } from 'node:fs';

import { areResourcesLive, checkResourcesSwitch } from '../resources-switch.ts';
import { textFiles } from './built-files.ts';
import { check } from './failures.ts';

const seo = (name: string) => readFileSync(new URL(`../../src/data/seo/${name}`, import.meta.url), 'utf8');

/** Runs every check on the built dist/ folder. */
export function checkLiveSite() {
	for (const file of textFiles('dist')) checkWording(file);

	for (const problem of checkResourcesSwitch('dist')) check(false, problem);
	const isLive = areResourcesLive('dist');

	checkRobots();
	if (!isLive) checkLlms();
	checkSitemap(isLive ? 16 : 15);
}

/**
 * Nothing points at Google Fonts, no script writes a cookie, and the two phrases the copy rules ban appear nowhere.
 * "Screen-reader" is always two words, and "nothing leaves your machine" is untrue because the Action runs on a GitHub machine.
 * @param file the built file to read
 */
function checkWording(file: string) {
	const text = readFileSync(file, 'utf8');
	check(!/fonts\.(googleapis|gstatic)\.com/.test(text), `${file} mentions Google Fonts`);
	check(!text.includes('document.cookie'), `${file} writes document.cookie`);
	check(!/screen-reader/i.test(text), `${file} says "screen-reader", which is two words`);
	check(!/nothing leaves your machine/i.test(text), `${file} says "nothing leaves your machine"`);
}

/** robots.txt is the a11ign-seo file byte for byte. */
function checkRobots() {
	check(readFileSync('dist/robots.txt', 'utf8') === seo('robots.txt'), 'dist/robots.txt differs from the a11ign-seo file');
}

/** So is llms.txt, while Resources is off. */
function checkLlms() {
	check(readFileSync('dist/llms.txt', 'utf8') === seo('llms.txt'), 'dist/llms.txt differs from the a11ign-seo file');
}

/**
 * The sitemap lists the pages on the live domain, each with this build's date: 15, and /resources makes 16.
 * @param expectedUrls how many pages it must list
 */
function checkSitemap(expectedUrls: number) {
	const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
	const entries = sitemap.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g).toArray();
	check(entries.length === expectedUrls, `sitemap lists ${entries.length} URLs, expected ${expectedUrls}`);
	check(!sitemap.includes('[YYYY-MM-DD]'), 'sitemap still has [YYYY-MM-DD]');
	check(!/404/.test(sitemap), 'sitemap lists the 404 page');
	const today = new Date().toISOString().slice(0, 10);
	for (const entry of entries) checkEntry(entry, today);
}

function checkEntry([, loc, lastmod]: RegExpExecArray, today: string) {
	check(loc.startsWith('https://www.a11ign.com/') || loc === 'https://www.a11ign.com/', `${loc} is not on https://www.a11ign.com`);
	check(lastmod === today, `${loc} lastmod is ${lastmod}, expected ${today}`);
}
