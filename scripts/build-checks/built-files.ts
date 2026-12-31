import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

function* walkEntry(file: string): Generator<string> {
	if (statSync(file).isDirectory()) yield* walk(file);
	else yield file;
}

/**
 * The built files that are text.
 * @param directory the built site's folder
 */
export const textFiles = (directory: string) => [...walk(directory)].filter((f) => /\.(html|css|js|xml|txt|svg)$/.test(f));

/**
 * Every file under a folder, however deep.
 * @param directory the folder to look in
 */
export function* walk(directory: string): Generator<string> {
	for (const name of readdirSync(directory)) yield* walkEntry(join(directory, name));
}
