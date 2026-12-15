import {makeCloak, pins} from './cloak';
import {createStage, type Motion} from './scenes/render';
import {onEagle, Tower, towerTier} from './scenes/interaction';

// The top of the corona, the glass facades and the wing. Each line uses
// a different close-up of the live frame, in the coordinates of the painting.
const materials = [
	{light: '#ac2f04', lines: [[875, 80, 399, 124], [792, 110, 486, 96]]},
	{light: '#005288', lines: [[788, 63, 524, 173], [728, 271, 638, 232]]},
	{light: '#731a81', lines: [[1015, 90, 486, 148], [948, 221, 543, 168]]},
];

export function animateHero(hero: HTMLElement) {
	const canvas = hero.querySelector<HTMLCanvasElement>('.stage')!;
	const cloth = hero.querySelector<HTMLCanvasElement>('.cloth')!;
	const fabric = cloth.getContext('2d');
	const letters = hero.querySelector<HTMLCanvasElement>('.lettering')!.getContext('2d');
	if (!fabric) return;
	const images = hero.querySelectorAll<HTMLImageElement>('.plate img');
	const button = hero.querySelector<HTMLButtonElement>('.playback')!;
	const pauseLabel = button.ariaLabel;
	const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
	const cloaks: ReturnType<typeof makeCloak>[] = [];
	let stage: ReturnType<typeof createStage>;
	let render: ((motion: Motion) => void) | undefined;
	let scene = 0, frame = 0, last = 0;
	let visible = false, paused = false;
	const tower = new Tower();
	const m: Motion = {time: 0, x: 0, y: 0, nearX: 0, nearY: 0, eyeX: 0, eyeY: 0, lock: 0, birdX: 0, birdY: 0, flock: 0, tower};
	let mouse: PointerEvent | undefined;
	let linger = 0;
	let drag: number | undefined;
	let plate = images[0].parentElement!;
	let hovering = false;
	fabric.translate(-768, -512);

	function shadeTitle(source: HTMLCanvasElement | HTMLImageElement) {
		if (!letters) return;
		const {width, height} = letters.canvas;
		const {light, lines} = materials[scene];
		// Keep the letters readable even in the gaps between the floors.
		letters.globalCompositeOperation = 'source-over';
		letters.fillStyle = light;
		letters.fillRect(0, 0, width, height);
		letters.globalCompositeOperation = 'screen';
		for (const [i, [left, top, w, h]] of lines.entries()) {
			letters.drawImage(source, left - (source === canvas ? 196 : 0), top, w, h, 0, i * height / 2, width, height / 2);
		}
	}

	function aim(step: number) {
		const box = hero.getBoundingClientRect();
		const scroll = Math.max(0, Math.min(1, -box.top / box.height));
		const ease = 1 - Math.exp(-step * 7);
		const active = mouse && mouse.clientY >= box.top && mouse.clientY <= box.bottom ? mouse : undefined;
		const x = active ? Math.max(-1, Math.min(1, (active.clientX - box.left) * 2 / box.width - 1)) : 0;
		const y = active ? (active.clientY - box.top) * 2 / box.height - 1 : 0;
		m.x += (x - m.x) * ease;
		m.y += (y - m.y) * ease;
		// The camera tracks a point between the cliff and the distant scene.
		// The near layer travels further, the sky lags the page while scrolling.
		const farX = 16 * m.x, farY = 12 * m.y + 56 * scroll;
		m.nearX = -54 * m.x;
		m.nearY = -36 * m.y - 88 * scroll;
		const rect = plate.getBoundingClientRect();
		const u = active ? (active.clientX - rect.left) * 1732 / rect.width : 1022;
		const v = active ? (active.clientY - rect.top) * 908 / rect.height : 335;
		const tracking = 1 - Math.exp(-step * 2.45);
		m.eyeX += (Math.tanh((u - 1022) / 315) - m.eyeX) * tracking;
		m.eyeY += (Math.tanh((v - 335) / 237) - m.eyeY) * tracking;
		m.lock += ((active ? 1 : 0) - m.lock) * (1 - Math.exp(-step * 1.65));
		if (scene === 1) tower.step(step);
		const gather = scene === 2 && active && hovering && onEagle(u, v);
		if (gather) {
			const follow = m.flock < .01 ? 1 : 1 - Math.exp(-step * 18);
			m.birdX += (u - m.birdX) * follow;
			m.birdY += (v - m.birdY) * follow;
		}
		m.flock += ((gather ? 1 : 0) - m.flock) * (1 - Math.exp(-step * 4.1));
		plate.style.translate = (farX / 17.32 - 59) + '% ' + (farY / 9.08 - 37.5) + '%';
		cloth.style.translate = m.nearX / 2.56 + '% ' + m.nearY / 1.92 + '%';
	}

	const draw = (now: number) => {
		const step = last ? Math.min(64, now - last) / 1000 : 0;
		last = now;
		m.time += step;
		if (render) {
			aim(step);
			render(m);
			shadeTitle(canvas);
		}
		fabric.clearRect(768, 512, cloth.width, cloth.height);
		cloaks[scene](fabric, m.time, !render);
		frame = requestAnimationFrame(draw);
	};

	function sync() {
		cancelAnimationFrame(frame);
		last = 0;
		button.hidden = cloth.hidden = reduced.matches;
		canvas.hidden = reduced.matches || !render;
		if (reduced.matches || !render) {
			plate.style.translate = cloth.style.translate = '';
			release();
			delete hero.dataset.grab;
		}
		const image = images[scene];
		if (!image.complete || !image.naturalWidth) {
			letters?.clearRect(0, 0, letters.canvas.width, letters.canvas.height);
			return;
		}
		if (reduced.matches || !render) shadeTitle(image);
		if (reduced.matches || paused || !visible || document.hidden) return;
		cloaks[scene] ??= makeCloak(image, scene);
		try {
			stage ??= createStage(canvas);
			render = stage?.(scene, image, pins[scene]);
		} catch (error) {
			console.warn('Hero scene unavailable', error);
			render = undefined;
		}
		canvas.hidden = !render;
		frame = requestAnimationFrame(draw);
	}
	const changeScene = (index: number) => {
		plate.style.translate = '';
		plate = images[index].parentElement!;
		scene = index;
		m.flock = 0;
		render = undefined;
		images[index].parentElement!.append(canvas, cloth);
		fabric.clearRect(768, 512, cloth.width, cloth.height);
		sync();
	};
	button.addEventListener('click', () => {
		release();
		paused = !paused;
		button.ariaLabel = paused ? button.dataset.play! : pauseLabel;
		hero.classList.toggle('paused', paused);
		sync();
	});
	function release() {
		if (drag === undefined) return;
		if (hero.hasPointerCapture(drag)) hero.releasePointerCapture(drag);
		drag = undefined;
		tower.release();
		delete hero.dataset.grab;
	}
	function point(event: PointerEvent) {
		if (!event.isPrimary || reduced.matches || paused || !render) return;
		window.clearTimeout(linger);
		mouse = event;
		hovering = !(event.target as Element).closest('a,button');
		if (!hovering && event.pointerType === 'touch') mouse = undefined;
		if (scene !== 1) return;
		const box = plate.getBoundingClientRect();
		const x = (event.clientX - box.left) * 1732 / box.width;
		const y = (event.clientY - box.top) * 908 / box.height;
		if (event.pointerId === drag) {
			tower.move(x, y);
			return;
		}
		const tier = hovering ? towerTier(x, y) : -1;
		if (tier < 0) {
			delete hero.dataset.grab;
			return;
		}
		hero.dataset.grab = 'ready';
		if (event.type === 'pointerdown' && event.button === 0) {
			drag = event.pointerId;
			hero.setPointerCapture(drag);
			tower.grab(tier, x, y);
			hero.dataset.grab = 'held';
			event.preventDefault();
		}
	}
	hero.addEventListener('pointerdown', point);
	hero.addEventListener('pointermove', point);
	hero.addEventListener('pointerleave', event => {
		if (!tower.dragging) {
			if (event.pointerType === 'touch') linger = window.setTimeout(() => { mouse = undefined; }, 1650);
			else mouse = undefined;
			delete hero.dataset.grab;
		}
	});
	hero.addEventListener('lostpointercapture', release);
	hero.addEventListener('pointercancel', release);
	hero.addEventListener('pointerup', release);
	window.addEventListener('blur', () => { mouse = undefined; release(); });
	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		sync();
	}).observe(hero.querySelector('.landscape')!);
	for (const image of images) image.addEventListener('load', sync);
	canvas.addEventListener('webglcontextlost', event => {
		event.preventDefault();
		stage = render = undefined;
		plate.style.translate = cloth.style.translate = '';
		release();
		canvas.hidden = true;
		if (images[scene].naturalWidth) shadeTitle(images[scene]);
	});
	canvas.addEventListener('webglcontextrestored', sync);
	document.addEventListener('visibilitychange', sync);
	reduced.addEventListener('change', sync);
	changeScene(0);
	return changeScene;
}
