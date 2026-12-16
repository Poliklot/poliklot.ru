import assert from 'node:assert/strict';
import test from 'node:test';
import {copy} from '../src/data/site.ts';
import {directions, partners} from '../src/data/stack.ts';
import {receiptLayout} from '../src/lib/stackReceipts.ts';
import {stackExamples} from '../src/data/stackExamples.ts';
import {marks} from '../src/data/marks.ts';
import {network, stackPlans} from '../src/data/stackPlans.ts';
import {distribute, halo, planLayout} from '../src/lib/stackLayout.ts';

const domains = copy.ru.stackDomains;
const names = domains.flatMap(domain => domain.tools);

test('the archive has one origin per register even in a large network', () => {
	const portal = stackPlans('ru').find(p => p.kind === 'receipts');
	for (const {tills} of portal.scopes) {
		const {archive, groups} = receiptLayout(tills);
		const sources = groups.flatMap(({till, others}) => [till, ...others]);
		assert.equal(sources.length, tills);
		assert.equal(new Set(sources.map(p => p.join(','))).size, tills);
		for (const [x, y] of sources) {
			assert.ok(x > 0 && x < 1000 && y > 0 && y < 600);
			assert.ok(Math.hypot(x - archive[0], y - archive[1]) > 120);
		}
	}
});

test('each tool has its own example in Russian and English', () => {
	for (const locale of ['ru', 'en']) {
		const examples = stackExamples(locale);
		assert.deepEqual(Object.keys(examples).sort(), [...names].sort());
		assert.equal(new Set(Object.values(examples)).size, names.length);
		for (const sentence of Object.values(examples)) {
			assert.equal(/[а-яё]/i.test(sentence), locale === 'ru');
			assert.ok(sentence.trim().length > 0);
		}
	}
});

test('each project grows its own connected network with stable stages and unique tool slots', () => {
	const plans = stackPlans('ru');
	const english = stackPlans('en');
	const flow = plan => plan.scopes.map(scope => scope.routes);
	assert.deepEqual(plans.map(flow), english.map(flow));
	assert.deepEqual(plans[0].scopes.map(s => s.tills), [1, 12, 120, 1200]);
	const growth = plans.map(p => p.scopes.map(s => network(s).ids.size).join('/'));
	assert.equal(new Set(growth).size, plans.length);
	for (const plan of [...plans, ...english]) {
		let previous = {ids: new Set(), links: []};
		for (const scope of plan.scopes) {
			const graph = network(scope);
			assert.ok(graph.ids.size > previous.ids.size);
			assert.ok(graph.links.length > previous.links.length);
			for (const key of previous.ids) assert.ok(graph.ids.has(key));
			const reached = new Set([scope.routes[0][0]]);
			for (const node of reached) {
				for (const [a, b] of graph.links) {
					if (a === node) reached.add(b);
					if (b === node) reached.add(a);
				}
			}
			assert.deepEqual(reached, graph.ids);
			previous = graph;
		}
		assert.deepEqual(previous.ids, new Set(Object.keys(plan.stages)));
		const used = new Set();
		for (const stage of Object.values(plan.stages)) {
			assert.ok(stage.title && stage.skill && stage.detail);
			for (const tool of stage.tools) {
				assert.ok(names.includes(tool));
				assert.ok(!used.has(tool), `${tool} cannot occupy two slots`);
				used.add(tool);
			}
		}
	}
});

test('the project stays clear of tools as each network grows on wide and narrow screens', () => {
	for (const plan of stackPlans('ru')) {
		for (const scope of plan.scopes) {
			const ids = [...network(scope).ids];
			for (const [width, height, portrait] of [[1210, 545, false], [740, 460, false], [310, 515, true], [390, 600, true]]) {
				const centers = planLayout(plan, ids, portrait, width, height);
				assert.equal(centers.size, ids.length);
				for (const [i, id] of ids.entries()) {
					const {x, y} = centers.get(id);
					assert.ok(x > 24 && x < width - 24 && y > 24 && y < height - 40);
					const axis = portrait ? y / height : x / width;
					assert.ok(plan.stages[id].side === 'left' ? axis < .31 : axis > .67);
					for (const other of ids.slice(0, i)) {
						const pos = centers.get(other);
						assert.ok(Math.hypot(pos.x - x, pos.y - y) >= 61);
					}
				}
			}
		}
	}
});

test('all stack tools have unique names, marks and four visible companions in both locales', () => {
	assert.deepEqual(copy.en.stackDomains.map(d => d.tools), domains.map(d => d.tools));
	assert.equal(new Set(names).size, names.length);
	assert.deepEqual(Object.keys(marks).sort(), [...names].sort());
	for (const {key} of domains) assert.ok(directions[key]);
	for (const name of names) {
		assert.ok(marks[name].motion);
		assert.match(marks[name].color, /^#[a-f0-9]{6}$/i);
		const peers = partners(name);
		assert.equal(peers.length, 4);
		assert.equal(new Set([name, ...peers]).size, 5);
		for (const peer of peers) assert.ok(names.includes(peer));
	}
	assert.deepEqual(partners('React'), ['TypeScript', 'Next.js', 'Storybook', 'Playwright']);
});

for (const [width, height, titleWidth, titleHeight] of [
	[320, 480, 295, 148], [375, 582, 322, 158], [1320, 646, 577, 208],
	[1512, 588, 583, 257], [1920, 886, 802, 312],
]) {
	test(`stack at ${width}px leaves the heading, edges and adjacent tools clear`, () => {
		const space = {width, height, titleWidth, titleHeight};
		const field = distribute(names, space);
		assert.deepEqual(distribute(names, space), field);
		assert.equal(field.length, names.length);
		for (const group of [field, ...domains.map(d => halo(d.tools.length, space))]) {
			for (const [index, {x, y, size}] of group.entries()) {
				assert.ok(size > 0 && Math.min(x, y, width - x, height - y) >= size / 2);
				const caption = group !== field && width > 672 ? 36 : 0;
				assert.ok(y + size / 2 + caption <= height);
				assert.ok(Math.abs(x - width / 2) >= (titleWidth + size) / 2 ||
					y + size / 2 + caption <= (height - titleHeight) / 2 ||
					y - size / 2 >= (height + titleHeight) / 2);
				for (const other of group.slice(0, index)) {
					assert.ok(Math.hypot(x - other.x, y - other.y) >= (size + other.size) / 2);
				}
			}
		}
	});
}
