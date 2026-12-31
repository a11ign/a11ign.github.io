import type { SelectOptions, TabSet } from './tabs.types.ts';

/** Install tabs (Claude Code | Codex): roving tabindex, arrows move and select, Home and End jump. */
export function setupTabs() {
	document.querySelectorAll<HTMLElement>('[data-agent-tabs]').forEach(setupTabList);
}

function setupTabList(list: HTMLElement) {
	const tabs = [...list.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
	const root = list.closest('[data-agent-setup]');
	const panel = root?.querySelector<HTMLElement>('[data-agent-panel]');
	if (!root || !panel) return;
	const set = { tabs, root, panel };
	makeTabPanel(set);
	for (const [index, tab] of tabs.entries()) {
		tab.addEventListener('click', () => select(set, tab, { focus: false }));
		tab.addEventListener('keydown', (event) => moveByKey(set, index, event));
	}
}

/**
 * Without JavaScript there are no tabs and both commands show, so the panel is only a tab panel from here on.
 * @param set the panel, and the tabs whose selected one labels it
 */
function makeTabPanel(set: TabSet) {
	const { tabs, panel } = set;
	panel.setAttribute('role', 'tabpanel');
	panel.setAttribute('aria-labelledby', (tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') ?? tabs[0]).id);
}

/**
 * Alt+Arrow is the browser's Back and Forward, so a key with a modifier is left alone.
 * @param set the tabs the key moves between
 * @param index where the focused tab is among them
 * @param event the key press
 */
function moveByKey(set: TabSet, index: number, event: KeyboardEvent) {
	if (event.altKey || event.ctrlKey || event.metaKey) return;
	const target = tabForKey(set.tabs, index, event.key);
	if (!target) return;
	event.preventDefault();
	select(set, target, { focus: true });
}

function tabForKey(tabs: HTMLButtonElement[], index: number, key: string) {
	const last = tabs.length - 1;
	const positions = new Map([
		['ArrowRight', index === last ? 0 : index + 1],
		['ArrowLeft', index === 0 ? last : index - 1],
		['Home', 0],
		['End', last],
	]);
	const position = positions.get(key);
	return position === undefined ? null : tabs[position];
}

function select({ tabs, root, panel }: TabSet, tab: HTMLButtonElement, { focus }: SelectOptions) {
	for (const other of tabs) markTab(other, tab);
	panel.setAttribute('aria-labelledby', tab.id);
	root.querySelectorAll<HTMLElement>('[data-agent-code]').forEach((code) => {
		code.toggleAttribute('data-active', code.dataset.agentCode === tab.dataset.agent);
	});
	if (focus) tab.focus();
}

function markTab(tab: HTMLButtonElement, chosen: HTMLButtonElement) {
	const isOn = tab === chosen;
	tab.setAttribute('aria-selected', String(isOn));
	tab.setAttribute('tabindex', isOn ? '0' : '-1');
}
