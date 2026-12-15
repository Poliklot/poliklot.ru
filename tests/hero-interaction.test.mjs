import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Tower, onEagle, towerTier} from '../src/lib/scenes/interaction.ts';

test('tower picking respects the sloping roof and all five storeys', () => {
	assert.equal(towerTier(700, 30), -1);
	assert.equal(towerTier(1100, 665), -1);
	assert.deepEqual([62, 210, 300, 390, 520].map(y => towerTier(1100, y)), [0, 1, 2, 3, 4]);
});

test('the grabbed floor resists motion and keeps spinning after release, then settles', () => {
	const tower = new Tower();
	tower.grab(2, 960, 320);
	tower.move(1240, 550);
	tower.step(1 / 60);
	assert.ok(tower.pull > 0 && tower.angle < 0 && tower.angle > -.1);
	tower.step(.11);
	assert.ok(tower.lift > 0 && tower.lift < 65);
	tower.release();
	const release = tower.angle;
	tower.step(.17);
	const momentum = tower.angle;
	assert.ok(momentum < release);
	tower.step(2);
	assert.ok(tower.lift < .01 && Math.abs(tower.pull) < .01);
	const rest = tower.angle;
	tower.step(.17);
	assert.ok(Math.abs(tower.angle - rest) < .001);
});

test('the flock gathers on the eagle, not on the foreground silhouette or the sky', () => {
	for (const [x, y] of [[700, 296], [525, 100], [1230, 162], [1100, 407]]) assert.ok(onEagle(x, y));
	for (const [x, y] of [[943, 605], [900, 45], [480, 474], [130, 312]]) assert.ok(!onEagle(x, y));
});
