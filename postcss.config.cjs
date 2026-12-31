const LIGHT = '[data-theme="light"]';
const SYSTEM_LIGHT = ':root:where(:not([data-theme]))';

/**
 * The design system keys its light theme on [data-theme="light"]. A visitor whose system is set to
 * light, and who has not pressed the theme toggle, has no data-theme attribute (and with JavaScript
 * off never will), so every light rule is repeated under prefers-color-scheme for that case.
 * :root:where(:not([data-theme])) has the specificity of [data-theme="light"], and the copy sits
 * straight after the original, so the cascade is the same either way.
 */
const systemLightTheme = () => ({
	postcssPlugin: 'a11ign-system-light-theme',
	Once(root, { AtRule }) {
		root.walkRules((rule) => addSystemCopy(rule, AtRule));
	},
});
systemLightTheme.postcss = true;

/**
 * Puts a copy of a light rule after it, for a visitor whose system asks for light.
 * @param rule the stylesheet rule to look at
 * @param AtRule PostCSS's constructor for the @media block
 */
function addSystemCopy(rule, AtRule) {
	if (!rule.selector.includes(LIGHT) || isAlreadyScoped(rule)) return;
	const selector = rule.selectors
		.filter((s) => s.includes(LIGHT))
		.map((s) => s.split(LIGHT).join(SYSTEM_LIGHT))
		.join(',');
	const media = new AtRule({ name: 'media', params: '(prefers-color-scheme: light)' });
	media.append(rule.clone({ selector }));
	rule.after(media);
}

/**
 * Whether a rule sits in keyframes, or already answers to the system's colour scheme.
 * @param rule the stylesheet rule to look at
 */
function isAlreadyScoped(rule) {
	for (let at = rule.parent; at && at.type !== 'root'; at = at.parent) {
		if (isScopingAtRule(at)) return true;
	}
	return false;
}

/**
 * Whether a block around a rule is one of those two kinds.
 * @param node a block around the rule
 */
function isScopingAtRule(node) {
	return node.type === 'atrule' && (node.name.endsWith('keyframes') || node.params.includes('prefers-color-scheme'));
}

module.exports = { plugins: [systemLightTheme()] };
