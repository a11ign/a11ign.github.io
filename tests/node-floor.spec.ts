/** `engines.node` tells a contributor which Node runs this site, and Astro refuses to build on one older than its own floor. */
import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

const readJson = (path: string) => JSON.parse(readFileSync(path, 'utf8'));

/**
 * Throws on any other form of range, so that one this cannot read never passes unread.
 * @param range an `engines.node` value
 */
const lowestNodeAllowed = (range: string) => {
	const version = /^>=(\d+(\.\d+){0,2})$/.exec(range)?.[1];
	if (!version) throw new Error(`cannot read the Node range "${range}": expected ">=x.y.z"`);
	return version;
};

const isAtLeast = (version: string, lowest: string) => version.localeCompare(lowest, undefined, { numeric: true }) >= 0;

/**
 * Whether a Node version is in a dependency's range: alternatives joined by `||`, each ">=x.y.z" or "^x.y.z".
 * @param version the version to look for
 * @param range a dependency's `engines.node` value
 */
const isAllowed = (version: string, range: string) =>
	range
		.split('||')
		.map((part) => part.trim())
		.map((part) => (part.startsWith('^') ? isInMajor(version, part.slice(1)) : isAtLeast(version, lowestNodeAllowed(part))))
		.includes(true);

const isInMajor = (version: string, from: string) => {
	const lowest = lowestNodeAllowed(`>=${from}`);
	return version.split('.', 1)[0] === lowest.split('.', 1)[0] && isAtLeast(version, lowest);
};

test('the Node floor in package.json is high enough for every direct dependency', () => {
	const { engines, dependencies, devDependencies } = readJson('package.json');
	const installed = readJson('package-lock.json').packages;
	const floor = lowestNodeAllowed(engines.node);
	const needingNewerNode = Object.keys({ ...dependencies, ...devDependencies }).filter((name) => {
		const range = installed[`node_modules/${name}`].engines?.node;
		return range && !isAllowed(floor, range);
	});
	expect(needingNewerNode).toEqual([]);
});
