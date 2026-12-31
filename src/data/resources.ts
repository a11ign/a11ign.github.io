import { readFileSync } from 'node:fs';

import type { ResourcePost } from './resources.types';
import realPosts from './resources-posts.json';

/** Resources goes live, everywhere at once, when the site has this many real posts. */
export const RESOURCES_MIN_POSTS = 3;

/**
 * The real posts live in resources-posts.json. RESOURCES_POSTS_FILE points a build at another list, which is how
 * the test builds a site with three posts without adding any.
 */
const file = process.env.RESOURCES_POSTS_FILE;
export const resourcePosts: ResourcePost[] = file ? JSON.parse(readFileSync(file, 'utf8')) : (realPosts as ResourcePost[]);

/**
 * The one switch. It turns on the nav link, the footer link, the sitemap entry, the llms.txt line, indexing,
 * and the filter chips with the "All resources" section. scripts/check-build.ts fails if any of them disagree.
 */
export const areResourcesLive = resourcePosts.length >= RESOURCES_MIN_POSTS;
