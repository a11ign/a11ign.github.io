import type { Menu, SetOptions } from './menu.types.ts';

export function setupMenu() {
	const button = document.querySelector<HTMLButtonElement>('[data-menu-button]');
	const panel = document.getElementById('a11ign-menu');
	if (!button || !panel) return;

	const menu = { button, panel };
	button.addEventListener('click', () => setMenu(menu, { open: !isOpen(menu) }));
	document.addEventListener('keydown', (event) => closeOnEscape(menu, event));
	closeWhenWide(menu);
}

function setMenu({ button, panel }: Menu, { open }: SetOptions) {
	button.setAttribute('aria-expanded', String(open));
	button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
	panel.classList.toggle('on', open);
}

function isOpen({ button }: Menu) {
	return button.getAttribute('aria-expanded') === 'true';
}

function closeOnEscape(menu: Menu, event: KeyboardEvent) {
	if (!(event.key === 'Escape' && isOpen(menu))) return;
	setMenu(menu, { open: false });
	menu.button.focus();
}

/**
 * The panel only exists below 860px, so it is closed when the window grows past that.
 * @param menu the button and the panel it opens
 */
function closeWhenWide(menu: Menu) {
	globalThis.matchMedia('(min-width: 861px)').addEventListener('change', (event) => {
		if (event.matches) setMenu(menu, { open: false });
	});
}
