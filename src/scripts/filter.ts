import type { FilterParts } from './filter.types.ts';

/** Resources filter chips: a chip shows only the matching posts, retitles the list and updates the count. */
export function setupFilter() {
	const parts = findFilterParts();
	if (!parts) return;
	for (const chip of parts.chips) chip.addEventListener('click', () => showChosen(parts, chip));
}

function findFilterParts(): FilterParts | null {
	const root = document.querySelector<HTMLElement>('[data-filter-root]');
	if (!root) return null;
	const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-chip]')];
	const posts = [...root.querySelectorAll<HTMLElement>('li[data-kind]')];
	const title = root.querySelector<HTMLElement>('[data-list-title]');
	const count = root.querySelector<HTMLElement>('[data-count]');
	return title && count ? { chips, posts, title, count } : null;
}

function showChosen(parts: FilterParts, chip: HTMLButtonElement) {
	const { chips, posts, title, count } = parts;
	const name = chip.dataset.chip ?? 'All';
	const kind = chip.dataset.kind;
	for (const other of chips) other.setAttribute('aria-pressed', String(other === chip));
	const matching = new Set(posts.filter((post) => !kind || post.dataset.kind === kind));
	for (const post of posts) post.hidden = !matching.has(post);
	title.textContent = name === 'All' ? 'All resources' : name;
	count.textContent = `Showing ${matching.size} of ${posts.length} resources`;
}
