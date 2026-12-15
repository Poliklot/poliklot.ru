import {makeCloak, pins} from './cloak';
import {createStage} from './scenes/render';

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
	let render: ((time: number, x: number, y: number) => void) | undefined;
	let scene = 0, frame = 0, last = 0, time = 0;
	let visible = false, paused = false;
	let x = 0, y = 0, targetX = 0, targetY = 0;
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

	const draw = (now: number) => {
		const step = last ? Math.min(64, now - last) / 1000 : 0;
		last = now;
		time += step;
		const ease = 1 - Math.exp(-step * 5);
		x += (targetX - x) * ease;
		y += (targetY - y) * ease;
		if (render) {
			render(time, x, y);
			shadeTitle(canvas);
		}
		fabric.clearRect(768, 512, cloth.width, cloth.height);
		cloaks[scene](fabric, time, !render || scene !== 0);
		frame = requestAnimationFrame(draw);
	};

	function sync() {
		cancelAnimationFrame(frame);
		last = 0;
		button.hidden = cloth.hidden = reduced.matches;
		canvas.hidden = reduced.matches || !render;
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
		scene = index;
		render = undefined;
		images[index].parentElement!.append(canvas, cloth);
		fabric.clearRect(768, 512, cloth.width, cloth.height);
		sync();
	};
	button.addEventListener('click', () => {
		paused = !paused;
		button.ariaLabel = paused ? button.dataset.play! : pauseLabel;
		hero.classList.toggle('paused', paused);
		sync();
	});
	hero.addEventListener('pointermove', event => {
		if (event.pointerType !== 'mouse' || reduced.matches || paused) return;
		const box = hero.getBoundingClientRect();
		targetX = 2 * (event.clientX - box.left) / box.width - 1;
		targetY = 2 * (event.clientY - box.top) / box.height - 1;
	});
	hero.addEventListener('pointerleave', () => { targetX = targetY = 0; });
	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		sync();
	}).observe(hero.querySelector('.landscape')!);
	for (const image of images) image.addEventListener('load', sync);
	canvas.addEventListener('webglcontextlost', event => {
		event.preventDefault();
		stage = render = undefined;
		canvas.hidden = true;
		if (images[scene].naturalWidth) shadeTitle(images[scene]);
	});
	canvas.addEventListener('webglcontextrestored', sync);
	document.addEventListener('visibilitychange', sync);
	reduced.addEventListener('change', sync);
	changeScene(0);
	return changeScene;
}
