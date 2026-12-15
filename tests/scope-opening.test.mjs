import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {route, stepId, workflow} from '../src/data/workflow.ts';
import {purchases} from '../src/data/coffee.ts';

test('the three assignments converge before independent review, rework and a staged rollout', () => {
	assert.deepEqual(route, [
		'request', 'clarify', 'reply', 'assign', 'build',
		'connector', 'archive', 'tests', 'merge', 'review', 'fix',
		'recheck', 'accept', 'finish', 'pilot', 'delivered',
	]);
});

test('each panel has a unique anchor and the six original links still work', () => {
	assert.equal(new Set(route.map(stepId)).size, route.length);
	assert.deepEqual(['request', 'clarify', 'build', 'review', 'accept', 'finish'].map(stepId),
		['scope-1', 'scope-2', 'scope-3', 'scope-4', 'scope-5', 'scope-6']);
});

test('the animated artwork ships locally with transparent hand and character sheets', () => {
	for (const sheet of ['igor', 'hands', 'cafe', 'client', 'plates', 'office']) {
		const file = readFileSync(new URL('../public/scenes/comic/' + sheet + '.webp', import.meta.url));
		assert.equal(file.toString('ascii', 8, 12), 'WEBP');
		if (sheet === 'cafe' || sheet === 'plates' || sheet === 'office') continue;
		assert.equal(file.toString('ascii', 12, 16), 'VP8X');
		assert.ok(file[20] & 16, 'transparent layer');
		assert.equal(file.readUIntLE(24, 3) + 1, sheet === 'client' ? 1774 : 3 * 512);
		assert.equal(file.readUIntLE(27, 3) + 1, sheet === 'client' ? 887 : 2 * 512);
	}
});

test('orders with matching numbers at different cafés have separate receipts', () => {
	assert.equal(new Set(purchases.map(order => order.file)).size, purchases.length);
	const matching = purchases.filter(order => order.number === 42);
	assert.deepEqual(matching.map(order => order.shop).sort(), ['03', '08']);
	assert.equal(matching.find(order => order.shop === '03').file, 'receipt-42');
	assert.equal(purchases.find(order => order.number === 79).file, 'receipt-79');
});

for (const [locale, {scene, briefs, orders, verified, results}] of Object.entries(workflow)) {
	test(`${locale}: each panel tells its part of the story without the animation`, () => {
		for (const step of route) assert.ok(scene[step].every(Boolean));
		assert.equal(scene.request[0], scene.delivered[0]);
		assert.match(scene.request[1], /12/);
		assert.equal(scene.clarify[0], scene.accept[0]);
		const agents = ['connector', 'archive', 'tests', 'review'];
		for (const step of agents) assert.ok(briefs[step]?.trim(), `Missing assignment for ${step}`);
		const roles = agents.map(step => scene[step][0]);
		assert.ok(roles.every(role => /ИИ|AI/.test(role)));
		assert.equal(new Set(roles).size, 4);
		assert.equal(scene.review[0], scene.recheck[0]);
		for (const step of ['merge', 'fix', 'accept', 'pilot']) assert.equal(scene[step][0], scene.build[0]);
		assert.match(scene.archive[1], /1[\s,]842/);
		assert.match(scene.review[1], /42/);
		assert.deepEqual(orders.map(label => label.match(/\d+/)?.[0]), ['42', '79']);
		assert.ok(results.every(Boolean) && verified);
		assert.equal(new Set([...results, verified]).size, 3);
	});
	for (const {number, shop, file: key} of purchases) {
		test(`${locale}: café ${shop}, order #${number} has a local sample receipt`, () => {
			const file = readFileSync(new URL(`../public/demo/${key}-${locale}.pdf`, import.meta.url));
			assert.equal(file.subarray(0, 5).toString(), '%PDF-');
			assert.ok(file.toString('latin1').trimEnd().endsWith('%%EOF'));
		});
	}
}
