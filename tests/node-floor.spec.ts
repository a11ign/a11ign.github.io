import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const readJson = (path: string) => JSON.parse(readFileSync(path, 'utf8'));

// Throws on any other form of range, so that one this cannot read never passes unread.
const lowestNodeAllowed = (range: string) => {
	const version = /^>=(\d+(\.\d+){0,2})$/.exec(range)?.[1];
	if (!version) throw new Error(`cannot read the Node range "${range}": expected ">=x.y.z"`);
	return version;
};

// `engines.node` tells a contributor which Node runs this site, and Astro refuses to build on one older than its own floor.
test('the Node floor in package.json is high enough for every direct dependency', () => {
	const { engines, dependencies, devDependencies } = readJson('package.json');
	const installed = readJson('package-lock.json').packages;
	const floor = lowestNodeAllowed(engines.node);
	const needingNewerNode = Object.keys({ ...dependencies, ...devDependencies }).filter((name) => {
		const range = installed[`node_modules/${name}`].engines?.node;
		return range && lowestNodeAllowed(range).localeCompare(floor, undefined, { numeric: true }) > 0;
	});
	expect(needingNewerNode).toEqual([]);
});
