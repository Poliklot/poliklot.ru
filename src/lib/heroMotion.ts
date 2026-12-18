import {makeCloak, pins} from './cloak';
import {elasticTitle} from './heroTitle';
import * as sound from './siteSound';
import {createStage, type Motion} from './scenes/render';
import {Flock, Iris, Tower, towerTier} from './scenes/interaction';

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
	const title = elasticTitle(hero.querySelector('h1')!, sound.letter);
	const images = hero.querySelectorAll<HTMLImageElement>('.plate img');
	const landscape = hero.querySelector<HTMLElement>('.landscape')!;
	const button = hero.querySelector<HTMLButtonElement>('.playback')!;
	const pauseLabel = button.ariaLabel;
	const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
	const touch = matchMedia('(pointer: coarse)');
	const cloaks: ReturnType<typeof makeCloak>[] = [];
	let stage: ReturnType<typeof createStage>;
	let render: ((motion: Motion) => void) | undefined;
	let scene = 0, frame = 0, last = 0, lastShade = 0;
	let frameMs = 1000 / 60;
	let visible = false, paused = false, inHero = false;
	const tower = new Tower();
	const m: Motion = {time: 0, x: 0, y: 0, nearX: 0, nearY: 0, iris: new Iris(), flock: new Flock(), tower};
	let mouse: PointerEvent | undefined;
	let linger = 0;
	let heldPointer: number | undefined;
	let plate = images[0].parentElement!;
	fabric.translate(-768, -512);

	function shadeTitle(source: HTMLCanvasElement | HTMLImageElement) {
		if (!letters) return;
		const {width, height} = letters.canvas;
		const {light, lines} = materials[scene];
		const scale = source === canvas ? canvas.width / 1536 : 1;
		// Keep the letters readable even in the gaps between the floors.
		letters.globalCompositeOperation = 'source-over';
		letters.fillStyle = light;
		letters.fillRect(0, 0, width, height);
		letters.globalCompositeOperation = 'screen';
		for (const [i, [left, top, w, h]] of lines.entries()) {
			const x = left - (source === canvas ? 196 : 0);
			letters.drawImage(source, x * scale, top * scale, w * scale, h * scale, 0, i * height / 2, width, height / 2);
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
		let farX = 16 * m.x, farY = 12 * m.y + 56 * scroll;
		m.nearX = -54 * m.x;
		m.nearY = -36 * m.y - 88 * scroll;
		const pointer = heldPointer === undefined ? active : mouse;
		let u = 1022, v = 335;
		if (pointer) {
			const rect = plate.getBoundingClientRect();
			u = (pointer.clientX - rect.left) * 1732 / rect.width;
			v = (pointer.clientY - rect.top) * 908 / rect.height;
		}
		if (scene === 0) {
			const {x, y, pulse} = m.iris;
			m.iris.step(step, u, v);
			if (m.iris.pulse < pulse) sound.cue('impact', .65);
			else if (step && Math.hypot(m.iris.x - x, m.iris.y - y) > 4 * step) sound.cue('sweep', .68);
			const kick = m.iris.shake;
			farX += kick * (Math.sin(73 * m.time) + .35 * Math.cos(117 * m.time));
			farY += kick * .77 * Math.sin(92 * m.time);
		}
		if (scene === 1) {
			const {shot, angle} = tower;
			tower.step(step);
			if (tower.shot < shot) sound.cue('beam', .82);
			if (step) sound.spin(Math.abs(tower.angle - angle) / step + .42 * tower.charge);
		}
		if (scene === 2) {
			m.flock.step(step, u, v);
			if (m.flock.held) sound.cue('wings', .68, 1 + .3 * m.flock.power);
			if (m.flock.flash === 1) sound.cue('spark', .5, 1 + .2 * m.flock.power);
		}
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
			// Never expose an empty buffer (or the previous scene) while
			// the first WebGL frame is pending. The painting stays underneath.
			if (canvas.hidden) canvas.hidden = false;
			// WebGL -> 2D copies can stall WebKit under load. Back off only
			// the colour wash, keeping the scene and letter physics live.
			if (step) frameMs += (step * 1000 - frameMs) * .1;
			const shadeInterval = frameMs > 24 ? 100 : 30;
			if (!step || !touch.matches || now - lastShade >= shadeInterval) {
				shadeTitle(canvas);
				lastShade = now;
			}
		}
		title.step(step);
		fabric.clearRect(768, 512, cloth.width, cloth.height);
		const bounce = scene === 0 ? 1 - .39 * m.iris.x + .26 * m.iris.y + .7 * m.iris.lock : 1;
		cloaks[scene](fabric, m.time, !render, bounce);
		frame = requestAnimationFrame(draw);
	};

	function sync() {
		cancelAnimationFrame(frame);
		last = 0;
		const active = !reduced.matches && !paused && visible && !document.hidden;
		if (!active) sound.spin(0);
		if (document.hidden || !visible) release();
		button.hidden = cloth.hidden = reduced.matches;
		if (reduced.matches || !render) {
			canvas.hidden = true;
			plate.style.translate = cloth.style.translate = '';
			release();
			delete hero.dataset.grab;
			delete hero.dataset.press;
		}
		if (!active) title.settle();
		const image = images[scene];
		if (!image.complete || !image.naturalWidth) {
			letters?.clearRect(0, 0, letters.canvas.width, letters.canvas.height);
			return;
		}
		if (!active) {
			if (reduced.matches || !render) shadeTitle(image);
			return;
		}
		cloaks[scene] ??= makeCloak(image, scene);
		try {
			stage ??= createStage(canvas, images, index => {
				if (index === scene) sync();
			});
			render = stage?.(scene, pins[scene]);
		} catch (error) {
			console.warn('Hero scene unavailable', error);
			render = undefined;
		}
		if (!render) {
			canvas.hidden = true;
			shadeTitle(image);
		}
		frame = requestAnimationFrame(draw);
	}
	const changeScene = (index: number) => {
		if (index !== scene) sound.cue('sweep');
		plate.style.translate = '';
		plate = images[index].parentElement!;
		scene = index;
		if (inHero) sound.setTheme(index);
		m.iris = new Iris();
		m.flock.reset();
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
	function release(event?: PointerEvent) {
		if (heldPointer === undefined || (event && event.pointerId !== heldPointer)) return;
		if (event?.type === 'pointerup' && scene !== 0) sound.cue('release', .55);
		if (hero.hasPointerCapture(heldPointer)) hero.releasePointerCapture(heldPointer);
		heldPointer = undefined;
		m.iris.held = false;
		m.flock.held = false;
		tower.release();
		delete hero.dataset.grab;
		delete hero.dataset.press;
	}
	function point(event: PointerEvent) {
		if (!event.isPrimary || reduced.matches || paused) return;
		window.clearTimeout(linger);
		mouse = event;
		const target = event.target as Element;
		if (heldPointer === undefined) {
			// Touch moves keep their original target even across adjacent letters.
			title.aim(event.pointerType === 'touch' && event.type === 'pointermove'
				? document.elementFromPoint(event.clientX, event.clientY) : target);
		}
		if (!render) return;
		if (scene === 0) m.iris.track();
		const hovering = !target.closest('a,button,.word');
		if (!hovering && event.pointerType === 'touch') mouse = undefined;
		if (heldPointer !== undefined && scene !== 1) return;
		const box = plate.getBoundingClientRect();
		const x = (event.clientX - box.left) * 1732 / box.width;
		const y = (event.clientY - box.top) * 908 / box.height;
		if (event.pointerId === heldPointer) {
			tower.move(x, y);
			return;
		}
		const key = scene === 1 ? 'grab' : 'press';
		const tier = scene === 1 ? towerTier(x, y) : 0;
		if (!hovering || tier < 0 || event.clientY > landscape.getBoundingClientRect().bottom) {
			delete hero.dataset[key];
			return;
		}
		hero.dataset[key] = 'ready';
		if (event.type === 'pointerdown' && event.button === 0) {
			heldPointer = event.pointerId;
			hero.setPointerCapture(heldPointer);
			if (scene === 0) {
				m.iris.press();
				sound.cue('impact');
			}
			if (scene === 1) {
				const ready = tower.shot >= 1;
				tower.grab(tier, x, y);
				if (ready) sound.cue('beam');
			}
			if (scene === 2) {
				m.flock.press(x, y);
				// A quick tap can end before the flock's first animation frame.
				sound.cue('wings', .68);
			}
			hero.dataset[key] = 'held';
			event.preventDefault();
		}
	}
	hero.addEventListener('pointerdown', point);
	hero.addEventListener('pointermove', point);
	hero.addEventListener('pointerleave', event => {
		if (heldPointer === undefined) {
			const clear = () => { mouse = undefined; };
			if (event.pointerType === 'touch') linger = window.setTimeout(clear, mouse ? 1650 : 630);
			else clear();
			delete hero.dataset.grab;
			delete hero.dataset.press;
		}
	});
	hero.addEventListener('lostpointercapture', release);
	hero.addEventListener('pointercancel', release);
	hero.addEventListener('pointerup', release);
	window.addEventListener('blur', () => { mouse = undefined; title.settle(); release(); });
	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		sync();
	}).observe(landscape);
	new IntersectionObserver(([entry]) => {
		inHero = entry.intersectionRatio >= .45;
		sound.setTheme(inHero ? scene : undefined);
	}, {threshold: .45}).observe(landscape);
	for (const image of images) image.addEventListener('load', () => {
		if (image === images[scene]) sync();
	});
	canvas.addEventListener('webglcontextlost', event => {
		event.preventDefault();
		stage = render = undefined;
		sound.spin(0);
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
