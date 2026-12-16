import test from 'node:test';
import assert from 'node:assert/strict';
import {teamJobs} from '../src/data/team.ts';
import {relay, taskPath, teamTiming} from '../src/lib/team.ts';

test('each example has a distinct name and three agent stages ending in a check', () => {
	for (const locale of ['ru', 'en']) {
		const jobs = teamJobs(locale);
		assert.equal(jobs.length, 20);
		assert.equal(new Set(jobs.map(job => job.title)).size, jobs.length);
		for (const {title, stages, replies} of jobs) {
			assert.ok(title && stages.every(Boolean));
			assert.equal(stages.length, 3);
			assert.equal(replies.length, stages.length);
			assert.ok(replies.every(line => line.trim() && line.length <= 25));
			assert.ok(['Тесты', 'Ревью', 'Testing', 'Review'].includes(stages.at(-1)));
		}
	}
});

test('each flight passes all three agents in label order and ends at the owner', () => {
	for (const mobile of [false, true]) {
		const end = mobile ? {x: 10, y: 645} : {x: 667, y: 350};
		const width = mobile ? 390 : 1340;
		const art = {x: 12, y: 24, size: mobile ? 330 : 600};
		const paths = new Set();
		const count = mobile ? 10 : 20;
		for (let i = 0; i < count; i++) {
			const {d, stops, checkpoints} = taskPath(art, width, 800, end, i, mobile);
			assert.doesNotMatch(d, /NaN|undefined|Infinity/);
			assert.equal(new Set(stops.map(p => p.face)).size, 3);
			stops.forEach(({x, y}, j) => {
				assert.ok(d.startsWith(checkpoints[j]));
				assert.ok(checkpoints[j].endsWith(x + ',' + y));
				if (j) assert.ok(checkpoints[j].length > checkpoints[j - 1].length);
			});
			assert.ok(d.endsWith(end.x + ',' + end.y));
			paths.add(d);
		}
		assert.equal(paths.size, count);
	}
});

test('a file pauses at the speaking agent before moving on and is delivered once', () => {
	const stops = [.43, .57, .81, 1];
	let previous = 0;
	const pauses = [0, 0, 0];
	for (let ms = -10000; ms < 8000; ms += 10) {
		const {stage, speaking, distance, delivered} = relay(ms / 1000, 10, stops);
		assert.ok(distance >= previous && distance <= 1);
		if (speaking && distance === stops[stage]) pauses[stage]++;
		if (delivered) assert.equal(distance, 1);
		previous = distance;
	}
	assert.ok(pauses.every(ticks => ticks >= 100));
	assert.equal(previous, 1);
});

test('every job gets all three replies, without two jobs using the same face', () => {
	for (const [count, compact] of [[10, true], [20, false], [20, true]]) {
		const timing = teamTiming(count, compact);
		const paths = Array.from({length: count}, (_, i) =>
			taskPath({x: 0, y: 0, size: 500}, 1000, 700, {x: 550, y: 450}, i, count === 10));
		const seen = paths.map(() => new Set());
		for (let ms = 0; ms < 140000; ms += 50) {
			const busy = new Set();
			paths.forEach(({stops}, i) => {
				const state = relay(timing.age(ms / 1000, i), timing.approach, [.4, .6, .8, 1]);
				if (!state.speaking) return;
				seen[i].add(state.stage);
				const {face} = stops[state.stage];
				assert.ok(!busy.has(face));
				busy.add(face);
			});
			assert.ok(busy.size <= (compact ? 1 : 2));
		}
		assert.ok(seen.every(replies => replies.size === 3));
	}
});
