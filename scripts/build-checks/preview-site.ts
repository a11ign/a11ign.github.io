/** A preview build keeps every internal link and asset under its base, and canonicals off it. */
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { areResourcesLive } from '../resources-switch.ts';
import { textFiles, walk } from './built-files.ts';
import { check } from './failures.ts';

/** The base a pull request preview is served under. */
export const BASE = '/pr-preview/pr-1/';
const internal = /\s(?:href|src)="(\/[^"]*)"/g;

/** Builds dist-preview, checks its pages, and returns how many internal URLs they hold. */
export function checkPreviewPages() {
	rmSync('dist-preview', { recursive: true, force: true });
	buildPreview('dist-preview');
	const pages = [...walk('dist-preview')].filter((f) => f.endsWith('.html'));
	return pages.reduce((total, file) => total + checkPage(file), 0);
}

function buildPreview(outDirectory: string, extra: Record<string, string> = {}) {
	execFileSync('npx', ['astro', 'build', '--outDir', outDirectory], { env: { ...process.env, BASE_PATH: BASE, ...extra }, stdio: 'pipe' });
}

function checkPage(file: string) {
	const html = readFileSync(file, 'utf8');
	const urls = html.matchAll(internal).map(([, url]) => url).toArray();
	for (const url of urls) check(url.startsWith('/pr-preview/pr-1/') || url === '/pr-preview/pr-1', `${file}: ${url} is not under the preview base`);
	for (const url of styleUrls(html)) check(false, `${file}: inline CSS url ${url}`);
	checkShareTags(file, html);
	return urls.length;
}

/**
 * The site's own addresses that a stylesheet names in url().
 * @param text a page or a stylesheet
 */
function styleUrls(text: string) {
	return text.matchAll(/url\((["']?)(\/[^)"']+)\1\)/g).map((match) => match[2]);
}

/**
 * A noindex page (the 404, and Resources while it is off) has no canonical.
 * @param file the page's path, for the message
 * @param html the page as built
 */
function checkShareTags(file: string, html: string) {
	const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1];
	const isNoindex = /<meta name="robots" content="noindex"/.test(html);
	if (!isNoindex) check(canonical?.startsWith('https://www.a11ign.com') && !canonical.includes('pr-preview'), `${file}: canonical is ${canonical}`);
	check(!/og:url" content="[^"]*pr-preview/.test(html), `${file}: og:url has the preview base`);
}

/** With real posts the Resources page is live, and its post links stay under the preview base too. */
export function checkPreviewWithPosts() {
	rmSync('dist-preview-posts', { recursive: true, force: true });
	buildPreview('dist-preview-posts', { RESOURCES_POSTS_FILE: fileURLToPath(new URL('../../tests/fixtures/resources-3-posts.json', import.meta.url)) });
	const livePage = readFileSync('dist-preview-posts/resources.html', 'utf8');
	for (const [, url] of livePage.matchAll(internal)) check(url.startsWith(BASE) || url === BASE.slice(0, -1), `dist-preview-posts/resources.html: ${url} is not under the preview base`);
	check(areResourcesLive('dist-preview-posts'), 'a build with 3 posts did not turn the Resources switch on everywhere');
	rmSync('dist-preview-posts', { recursive: true, force: true });
}

/** Every address a preview stylesheet names is under the base too. */
export function checkPreviewStyles() {
	const sheets = textFiles('dist-preview').filter((f) => f.endsWith('.css'));
	for (const file of sheets) checkStyle(file);
}

function checkStyle(file: string) {
	const urls = styleUrls(readFileSync(file, 'utf8'));
	for (const url of urls) check(url.startsWith('/pr-preview/pr-1/'), `${file}: ${url} is not under the preview base`);
}
