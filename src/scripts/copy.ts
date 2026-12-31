import type { CopyParts } from './copy.types.ts';

const COPIED_FOR_MS = 2000;
const COPIED = 'Copied to clipboard';
const FAILED = "Couldn't copy. The text is selected, so you can copy it yourself.";
/** A live region only announces a change, so it is emptied first and filled a moment later: the same message twice still speaks twice. */
const ANNOUNCE_AFTER_MS = 50;

export function setupCopyButtons() {
	document.querySelectorAll<HTMLElement>('.a1-code').forEach((block) => {
		const button = block.querySelector<HTMLButtonElement>('[data-copy]');
		const status = block.querySelector<HTMLElement>('[data-copy-status]');
		if (!button || !status || button.dataset.ready) return;
		button.dataset.ready = 'true';
		button.addEventListener('click', () => void copy({ block, button, status }));
	});
}

async function copy(parts: CopyParts) {
	const { block, button, status } = parts;
	const code = block.querySelector('pre code');
	if (!code) return;
	clearTimeout(Number(button.dataset.timer));
	status.textContent = '';
	const isCopied = await tryToWrite(code.textContent ?? '');
	if (isCopied) showCopied(parts);
	else showFailure(parts, code);
}

async function tryToWrite(text: string) {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		return false;
	}
}

function showCopied(parts: CopyParts) {
	const { button } = parts;
	button.textContent = 'Copied';
	announce(parts, COPIED);
	button.dataset.timer = String(globalThis.setTimeout(() => reset(parts), COPIED_FOR_MS));
}

function reset(parts: CopyParts) {
	const { button, status } = parts;
	button.textContent = 'Copy';
	status.textContent = '';
}

function showFailure(parts: CopyParts, code: Element) {
	const { button } = parts;
	selectText(code);
	button.textContent = 'Copy';
	announce(parts, FAILED);
}

function selectText(node: Element) {
	const selection = globalThis.getSelection();
	if (!selection) return;
	const range = document.createRange();
	range.selectNodeContents(node);
	selection.removeAllRanges();
	selection.addRange(range);
}

function announce(parts: CopyParts, message: string) {
	const { status } = parts;
	status.textContent = '';
	if (message) globalThis.setTimeout(() => (status.textContent = message), ANNOUNCE_AFTER_MS);
}
