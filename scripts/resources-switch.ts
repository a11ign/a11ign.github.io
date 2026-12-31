/**
 * The Resources switch (src/data/resources.ts) turns six things on or off together. This reads all six out of a built
 * site, by name, and reports any that disagree with the rest, so a half-launched Resources page cannot ship.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const RESOURCES_LINK = /href="[^"]*\/resources"/;

/**
 * True when all six outputs are on.
 * @param directory the built site's folder
 */
export const areResourcesLive = (directory: string) => Object.values(resourcesSignals(directory)).every(Boolean);

/**
 * Reads each of the six outputs out of a built site: true where Resources is on.
 * @param directory the built site's folder
 */
export function resourcesSignals(directory: string) {
	const read = (name: string) => readFileSync(join(directory, name), 'utf8');
	const home = read('index.html');
	const page = read('resources.html');
	return {
		...linkSignals(home),
		'sitemap entry': read('sitemap.xml').includes('https://www.a11ign.com/resources</loc>'),
		'llms.txt line': read('llms.txt').includes('](https://www.a11ign.com/resources)'),
		indexing: !/<meta name="robots" content="noindex"/.test(page),
		'filter chips and "All resources"': page.includes('data-chip=') && page.includes('id="all"'),
	};
}

function linkSignals(home: string) {
	const nav = home.slice(home.indexOf('class="sn"'), home.indexOf('</header>'));
	const footer = home.slice(home.indexOf('<footer'), home.indexOf('</footer>'));
	return { 'nav link': RESOURCES_LINK.test(nav), 'footer link': RESOURCES_LINK.test(footer) };
}

/**
 * Returns the problems found: empty when all six outputs are on, or all six are off.
 * @param directory the built site's folder
 */
export function checkResourcesSwitch(directory: string): string[] {
	if (!existsSync(join(directory, 'resources.html'))) return [`${directory}/resources.html is missing`];
	const outputs = Object.entries(resourcesSignals(directory));
	const on = outputs.filter(([, isOn]) => isOn).map(([name]) => name);
	const off = outputs.filter(([, isOn]) => !isOn).map(([name]) => name);
	if (on.length === 0 || off.length === 0) return [];
	return [`the Resources switch disagrees with itself: on for ${on.join(', ')}; off for ${off.join(', ')}`];
}
