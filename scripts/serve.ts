/**
 * A small static server for dist/ that answers like GitHub Pages: /docs serves docs.html, and an unknown address
 * serves 404.html with a 404 status.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, normalize } from 'node:path';

import type { Served, ServeOptions, Site } from './serve.types.ts';

const types: Record<string, string> = {
	'.html': 'text/html; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.ico': 'image/x-icon',
	'.xml': 'application/xml; charset=utf-8',
	'.txt': 'text/plain; charset=utf-8',
	'.woff': 'font/woff',
	'.woff2': 'font/woff2',
};

/**
 * Serves a built site on 127.0.0.1, and says which port it got.
 * @param directory the built site's folder
 * @param options the port to listen on (0 takes any free one), and the preview prefix, e.g. /pr-preview/pr-1
 */
export function serve(directory: string, options: ServeOptions = {}): Promise<Served> {
	const { port = 0, base = '' } = options;
	const site = { directory, prefix: base.replace(/\/$/, '') };
	const server = createServer((request, response) => answer(site, request, response));
	return new Promise((resolve) => {
		server.listen(port, '127.0.0.1', () => resolve({ server, port: listeningPort(server.address()) }));
	});
}

function answer(site: Site, request: IncomingMessage, response: ServerResponse) {
	const file = fileFor(site, new URL(request.url ?? '/', 'http://localhost').pathname);
	const found = file ?? join(site.directory, '404.html');
	response.writeHead(file ? 200 : 404, { 'content-type': types[extname(found)] ?? 'application/octet-stream' });
	response.end(existsSync(found) ? readFileSync(found) : 'Not found');
}

function fileFor({ directory, prefix }: Site, pathname: string) {
	const isUnderPrefix = pathname === prefix || pathname.startsWith(`${prefix}/`);
	return isUnderPrefix ? resolveFile(directory, pathname.slice(prefix.length) || '/') : null;
}

function resolveFile(directory: string, pathname: string) {
	const clean = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '');
	const candidates = [clean, `${clean}.html`, join(clean, 'index.html')];
	return candidates.map((candidate) => join(directory, candidate)).find((file) => isServable(directory, file)) ?? null;
}

function isServable(directory: string, file: string) {
	return file.startsWith(directory) && existsSync(file) && statSync(file).isFile();
}

function listeningPort(address: ReturnType<ReturnType<typeof createServer>['address']>) {
	if (address === null || typeof address === 'string') throw new Error(`the server has no port: ${address}`);
	return address.port;
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const { port } = await serve(join(process.cwd(), process.argv[2] ?? 'dist'), { port: Number(process.argv[3] ?? 4321), base: process.argv[4] ?? '' });
	console.log(`serving on http://127.0.0.1:${port}`);
}
