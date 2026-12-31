#!/usr/bin/env node
/**
 * Static checks on the built site: what dist/ must and must not contain, and that a pull request
 * preview build (BASE_PATH=/pr-preview/pr-1/) keeps every internal link and asset under its base.
 */
import { existsSync, rmSync } from 'node:fs';

import { check, failures } from './build-checks/failures.ts';
import { checkLiveSite } from './build-checks/live-site.ts';
import { checkPreviewInBrowser } from './build-checks/preview-browser.ts';
import { BASE, checkPreviewPages, checkPreviewStyles, checkPreviewWithPosts } from './build-checks/preview-site.ts';

checkLiveSite();
const checked = checkPreviewPages();
checkPreviewWithPosts();
checkPreviewStyles();
await checkPreviewInBrowser();
check(checked > 100, `only ${checked} internal URLs were checked`);
check(existsSync('dist-preview/index.html'), 'preview build has no index.html');
rmSync('dist-preview', { recursive: true, force: true });

if (failures.length > 0) {
	console.error(`check-build: ${failures.length} problem(s)\n${failures.map((f) => `  - ${f}`).join('\n')}`);
	process.exit(1);
}
console.log(`check-build: ok (${checked} internal URLs under ${BASE})`);
