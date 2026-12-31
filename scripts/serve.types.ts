import type { Server } from 'node:http';

export type ServeOptions = { port?: number; base?: string; };

export type Served = { server: Server; port: number; };

/** What a request is answered from: the built site's folder, and the prefix it is served under. */
export type Site = { directory: string; prefix: string; };
