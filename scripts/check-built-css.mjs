import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';

// Check the shipped artifact, not just the valid source CSS/dev server.
const assets = new URL('../dist/_astro/', import.meta.url);
const files = readdirSync(assets).filter(name => name.endsWith('.css'));
assert.ok(files.length, 'Build the site before checking production CSS');
const css = files.map(name => readFileSync(new URL(name, assets), 'utf8')).join('\n');

for (const [, value] of css.matchAll(/(?:^|[;{])\s*animation\s*:\s*([^;{}]+)/g)) {
	assert.doesNotMatch(value, /(?:^|\s)--[\w-]+(?:\s|,|$)/,
		'CSS minification folded a named timeline into an unsupported animation shorthand');
}

// All panels share one grid. The text version must remain readable without the player.
assert.match(css, /\.comic[^{}]*\[data-painted\][^{}]*\{[^}]*display:\s*grid/, 'Missing comic page grid');
for (const path of ['index.html', 'en/index.html']) {
	const html = readFileSync(new URL('../dist/' + path, import.meta.url), 'utf8');
	const panels = html.match(/<article\b[^>]*\bdata-step=[^>]+>/g) ?? [];
	assert.ok(panels.length > 1, 'Expected a server-rendered comic');
	for (const panel of panels) assert.doesNotMatch(panel, /\shidden\b/, 'Comic panel hidden before JavaScript');
}

console.log(`Production CSS checked: ${files.length} assets, animation shorthand and workflow visibility.`);
