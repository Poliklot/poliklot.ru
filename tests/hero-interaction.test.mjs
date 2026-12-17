import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Flock, Iris, Tower, towerTier} from '../src/lib/scenes/interaction.ts';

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

const airborne = flock => flock.progress.filter(t => t >= 0 && t < 1).length;
function frames(flock, count) {
	for (let i = 0; i < count; i++) flock.step(1 / 60, 1096, 210);
}

test('no flight before a press, even a tap between frames opens the bill until the last arrival', () => {
	const flock = new Flock();
	frames(flock, 240);
	assert.equal(airborne(flock), 0);
	assert.equal(flock.jaw, 0);
	flock.press(1096, 210);
	flock.held = false;
	frames(flock, 30);
	assert.equal(airborne(flock), 3);
	assert.ok(flock.jaw > .95);
	frames(flock, 76);
	assert.equal(airborne(flock), 1);
	assert.ok(flock.jaw > .95);
	frames(flock, 100);
	assert.equal(airborne(flock), 0);
	assert.ok(flock.jaw < .01);
});

test('holding increases both flight speed and density, then release stops new launches', () => {
	const flock = new Flock();
	flock.press(1096, 210);
	const speed = () => {
		const index = flock.progress.findIndex(t => t >= 0 && t < .9);
		const start = flock.progress[index];
		flock.step(1 / 60, 1096, 210);
		return (flock.progress[index] - start) * 60;
	};
	const slow = speed();
	frames(flock, 40);
	const initial = airborne(flock);
	frames(flock, 80);
	const middle = airborne(flock);
	frames(flock, 190);
	assert.ok(speed() > 2 * slow);
	assert.ok(initial < middle && middle < airborne(flock));
	assert.ok(airborne(flock) >= 23 && airborne(flock) <= 25);
	flock.held = false;
	frames(flock, 45);
	assert.equal(airborne(flock), 0);
	frames(flock, 90);
	assert.equal(flock.jaw, 0);
});

test('repeated taps add birds and switching scenes clears even a held flight', () => {
	const flock = new Flock();
	flock.press(1096, 210);
	flock.held = false;
	frames(flock, 18);
	flock.press(1096, 210);
	assert.equal(airborne(flock), 4);
	flock.reset();
	frames(flock, 120);
	assert.equal(flock.held, false);
	assert.ok(flock.progress.every(t => t === -1));
	assert.equal(flock.jaw, 0);
});

test('each bird takes off from the pointer and keeps its origin while the next follow the drag', () => {
	const flock = new Flock();
	flock.press(921, 317);
	assert.equal(flock.progress[0], 0);
	flock.step(.05, 1050, 404);
	flock.step(.05, 1087, 412);
	flock.step(.05, 1173, 428);
	assert.deepEqual([...flock.origins.slice(0, 6)], [921, 317, 1087, 412, 1173, 428]);
	assert.ok(flock.jaw > .98);
	frames(flock, 30);
	assert.deepEqual([...flock.origins.slice(0, 8)], [921, 317, 1087, 412, 1096, 210, 1096, 210]);
});

test('the eye tracks without contracting and a short press ignites a pulse that settles', () => {
	const iris = new Iris();
	for (let i = 0; i < 15; i++) iris.step(1 / 60, 1510, 193);
	assert.ok(iris.x > .8 && iris.y < -.46);
	assert.equal(iris.lock, 0);
	assert.equal(iris.shake, 0);
	const idle = iris.fire;
	iris.press();
	iris.held = false;
	for (let i = 0; i < 10; i++) iris.step(1 / 60, 1510, 193);
	assert.ok(iris.lock > .95 && iris.shake > 1);
	assert.ok(iris.fire - idle > 4 / 6);
	for (let i = 0; i < 70; i++) iris.step(1 / 60, 1022, 335);
	assert.ok(iris.lock < .002);
	assert.equal(iris.shake, 0);
});

test('sustained pressure repeats the shock wave without resetting the fire clock', () => {
	const iris = new Iris();
	iris.press();
	for (let i = 0; i < 45; i++) iris.step(1 / 60, 1022, 335);
	assert.equal(iris.shake, 0);
	assert.equal(iris.pulse, 0);
	iris.step(.041, 1022, 335);
	assert.ok(iris.shake > 8 && iris.pulse < .1);
	assert.ok(iris.lock > .99 && iris.fire > 4);
});

test('idle glances yield to pointer input and never trigger the press effect', () => {
	const iris = new Iris();
	for (let i = 0; i < 300 && Math.abs(iris.x) < .6; i++) iris.step(1 / 60, 1022, 335);
	assert.ok(Math.abs(iris.x) >= .6);
	assert.equal(iris.lock, 0);
	assert.equal(iris.shake, 0);
	iris.track();
	for (let i = 0; i < 15; i++) iris.step(1 / 60, 1022, 335);
	assert.ok(Math.abs(iris.x) < .1);
	iris.press();
	for (let i = 0; i < 360; i++) {
		iris.step(1 / 60, 1022, 335);
		assert.ok(Math.abs(iris.x) < .1);
	}
});

test('the tower fires on its own and responds to a grab between shots', () => {
	const tower = new Tower();
	tower.step(1.95);
	assert.equal(tower.shot, 1);
	tower.step(.1);
	assert.ok(tower.shot < .1);
	tower.step(1.2);
	assert.equal(tower.shot, 1);
	tower.grab(1, 1200, 210);
	tower.step(.25);
	assert.ok(tower.charge > .7 && tower.shot < .25);
	tower.release();
	tower.step(1);
	assert.ok(tower.charge < .01);
});

test('the initial and last touched glyph stay stretched on leave, pause and resize', async () => {
	const {elasticTitle} = await import('../src/lib/heroTitle.ts');
	const original = globalThis.ResizeObserver;
	let remeasure;
	globalThis.ResizeObserver = class {
		constructor(callback) { remeasure = callback; }
		observe() {}
	};
	try {
		const words = ['Игорь', 'Майоров'].map(text => ({
			offsetWidth: text.length * 100,
			children: Array.from(text, textContent => ({textContent, offsetWidth: 100, style: {}})),
		}));
		const glyphs = words.flatMap(word => word.children);
		const calls = [];
		const title = elasticTitle({offsetWidth: 700, querySelectorAll: () => words}, (...args) => calls.push(args));
		const stretched = () => glyphs.filter(g => Number(/scale\(([\d.]+)/.exec(g.style.transform)?.[1]) > 1.3);
		const initial = stretched();
		assert.equal(initial.length, 1);
		const next = initial[0] === glyphs[8] ? glyphs[7] : glyphs[8];
		title.aim(next);
		title.step(.04);
		title.aim(null);
		title.step(1);
		assert.deepEqual(stretched(), [next]);
		assert.deepEqual(calls, [[1, glyphs.indexOf(next) - 5]]);
		title.aim(glyphs[0]);
		title.settle();
		remeasure();
		title.step(10);
		assert.deepEqual(stretched(), [glyphs[0]]);
	} finally {
		if (original) globalThis.ResizeObserver = original;
		else delete globalThis.ResizeObserver;
	}
});
