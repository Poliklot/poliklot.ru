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
	const [reader] = html.match(/<details\b[^>]*id="comic-reader"[^>]*>/) ?? [];
	assert.ok(reader, 'Expected a comic that can also be opened without JavaScript');
	assert.doesNotMatch(reader, /\sopen\b/, 'The comic must start collapsed');
	const invitation = html.slice(html.indexOf('id="how-i-work"'), html.indexOf(reader));
	assert.match(invitation, /<button\b[^>]*aria-controls="comic-reader"[^>]*aria-expanded="false"/, 'Missing comic launcher');
	assert.match(invitation, /<a\b[^>]*href="#cabinet"/, 'The portal must also be reachable without opening the comic');
	const panels = html.match(/<article\b[^>]*\bdata-step=[^>]+>/g) ?? [];
	assert.ok(panels.length > 1, 'Expected a server-rendered comic');
	for (const panel of panels) assert.doesNotMatch(panel, /\shidden\b/, 'Comic panel hidden before JavaScript');
	const finalPanel = html.slice(html.lastIndexOf(panels.at(-1))).split('</article>')[0];
	assert.match(finalPanel, /<a\b[^>]*href="#cabinet"/, 'The last panel must lead to the customer portal');
	const [portal] = html.match(/<dialog\b[^>]*id="cabinet"[^>]*>[\s\S]*?<\/dialog>/) ?? [];
	assert.ok(portal, 'Missing customer portal dialog');
	assert.equal(portal.match(/href="\/demo\/[^"]+\.pdf"/g)?.length, 3, 'Expected all three receipts inside the portal');
}

console.log(`Production CSS checked: ${files.length} assets, animation shorthand and workflow visibility.`);
