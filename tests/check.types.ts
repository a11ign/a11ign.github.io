import type { PAGES } from './pages.ts';

export type PageEntry = (typeof PAGES)[number];

export type View = { width: number; scheme: 'light' | 'dark'; };
