import {route} from '../../data/workflow';
import {paint, type Shot, type Art} from './stage';

async function load(file: string) {
	const art = new Image();
	art.src = '/scenes/comic/' + file + '.webp';
	await art.decode();
	return art;
}

export function startComic(root: HTMLElement) {
	const strip = root.querySelector<HTMLElement>('.comic')!;
	const cabinet = root.querySelector<HTMLDialogElement>('#cabinet')!;
	const orders = Array.from(strip.querySelectorAll<HTMLButtonElement>('.orders button'));
	const controls = root.querySelector<HTMLElement>('.playback')!;
	const pause = controls.querySelector<HTMLButtonElement>('.pause')!;
	const pauseLabel = pause.ariaLabel;
	const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
	const line = strip.querySelector<HTMLElement>('[data-verified]')!;
	const question = line.textContent;
	let art: Art | undefined;
	let still = reduced.matches;
	let paused = false;
	let last = 0;
	let frame = 0;
	let nextPanel = 0;

	const panels = route.map((step, index) => {
		const el = strip.querySelector<HTMLElement>(`[data-step="${step}"]`)!;
		const canvas = el.querySelector('canvas')!;
		const context = canvas.getContext('2d', {alpha: false});
		const shot: Shot = {step, time: 0, clock: index * 1.31, checks: [], aim: 0};
		return {el, canvas, context, shot, visible: false, inView: false, aim: 0};
	});
	if (panels.some((panel) => !panel.context)) return;
	const accept = panels.find((panel) => panel.shot.step === 'accept')!;

	// Each panel is printed once. Scrolling back resumes its actors in place.
	function draw(now: number) {
		if (!art || document.hidden) return;
		// A direct link to the portal still needs a finished panel behind the tablet.
		const covered = cabinet.matches(':modal');
		if (covered && last) return;
		const moving = !paused && !still && !covered;
		const dt = last ? Math.max(0, Math.min(80, now - last)) / 1000 : 0;
		last = now;
		nextPanel -= dt;
		let active = false;
		for (const panel of panels) {
			if (!panel.visible) continue;
			active = true;
			const {el, shot, context} = panel;
			if (!el.hasAttribute('data-shown')) {
				if (moving && nextPanel > 0 && !el.matches(':focus-within, :target')) continue;
				nextPanel = 0.43;
				if (!moving) shot.time = 3.2;
				el.setAttribute('data-shown', covered ? 'instant' : '');
			}
			if (moving) {
				shot.clock += dt;
				// Start the action when the reader can see it. Breathing starts with the frame.
				if (panel.inView || shot.time > 0) shot.time += dt;
				shot.aim += (panel.aim - shot.aim) * (1 - Math.exp(-7 * dt));
			}
			paint(context!, art, shot, still);
		}
		if (active && moving) frame = requestAnimationFrame(draw);
	}

	function sync() {
		cancelAnimationFrame(frame);
		last = 0;
		draw(performance.now());
	}

	function motion() {
		still = reduced.matches;
		controls.hidden = still;
		strip.toggleAttribute('data-rolling', !paused && !still);
		sync();
	}

	// A fast scroll or direct link can skip entire rows. Leave those frames
	// complete above the reader without running their entrance animations.
	const viewport = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				const panel = panels.find((panel) => panel.el === entry.target)!;
				panel.visible = entry.intersectionRatio >= 0.12;
				panel.inView = entry.intersectionRatio >= 0.55 || entry.boundingClientRect.height > innerHeight;
			}
			const first = panels.findIndex((panel) => panel.visible);
			for (let i = 0; i < first; i++) {
				const {el, shot, context} = panels[i];
				if (el.hasAttribute('data-shown')) continue;
				shot.time = 3.2;
				el.setAttribute('data-shown', 'instant');
				paint(context!, art!, shot, still);
			}
			sync();
		},
		{threshold: [0.12, 0.55]},
	);
	const sizes = new ResizeObserver((entries) => {
		for (const entry of entries) {
			const canvas = entry.target as HTMLCanvasElement;
			const {width, height} = entry.contentRect;
			if (!width || !height) continue;
			const scale = Math.min(devicePixelRatio, 2, 1360 / width);
			canvas.width = Math.round(width * scale);
			canvas.height = Math.round(height * scale);
			const panel = panels.find((panel) => panel.canvas === canvas)!;
			if (!panel.visible && panel.el.hasAttribute('data-shown')) {
				paint(panel.context!, art!, panel.shot, still);
			}
		}
		sync();
	});

	// Reserve the page before following a deep link. Failed artwork falls back to the printed dialogue.
	strip.dataset.painted = '';
	if (location.hash) {
		window.addEventListener(
			'pageshow',
			() => {
				const target = document.getElementById(location.hash.slice(1));
				if (scrollY === 0 && target && root.contains(target)) target.scrollIntoView({behavior: 'instant'});
			},
			{once: true},
		);
	}
	const preload = new IntersectionObserver(
		async ([entry], observer) => {
			if (!entry.isIntersecting) return;
			observer.disconnect();
			try {
				const [plates, igor, hands, cafe, office, client] = await Promise.all(
					['plates', 'igor', 'hands', 'cafe', 'office', 'client'].map(load),
				);
				art = {plates, igor, hands, cafe, office, client, en: document.documentElement.lang.startsWith('en')};
			} catch {
				delete strip.dataset.painted;
				return;
			}
			for (const panel of panels) {
				panel.canvas.hidden = false;
				sizes.observe(panel.canvas);
				viewport.observe(panel.el);
				panel.el.addEventListener('pointermove', (event) => {
					if (event.pointerType !== 'mouse') return;
					const box = panel.el.getBoundingClientRect();
					panel.aim = Math.min(1, Math.max(-1, ((event.clientY - box.top) / box.height) * 3 - 1.7));
				});
				panel.el.addEventListener('pointerleave', () => (panel.aim = 0));
			}
			motion();
			reduced.addEventListener('change', motion);
			document.addEventListener('visibilitychange', sync);
			// The panel is already painted. Resume on the next frame instead of
			// repainting the same pose during the dialog's final layout.
			cabinet.addEventListener('close', () => {
				if (paused || still) return;
				last = 0;
				cancelAnimationFrame(frame);
				frame = requestAnimationFrame(draw);
			});
		},
		{rootMargin: '700px'},
	);
	preload.observe(strip);

	orders.forEach((order, index) =>
		order.addEventListener('click', () => {
			const shot = accept.shot;
			if (shot.checks.at(-1)?.index === index) return;
			shot.checks = shot.checks.filter((test) => test.index !== index);
			shot.checks.push({index, time: paused || still ? -1 : shot.time});
			order.toggleAttribute('data-checked', true);
			orders.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
			line.textContent = shot.checks.length === orders.length ? line.dataset.verified! : order.dataset.result!;
			sync();
		}),
	);

	pause.addEventListener('click', () => {
		paused = !paused;
		pause.toggleAttribute('data-paused', paused);
		pause.ariaLabel = paused ? pause.dataset.play! : pauseLabel;
		motion();
	});
	controls.querySelector('.replay')!.addEventListener('click', () => {
		if (paused) pause.click();
		for (const {el, shot} of panels) {
			el.removeAttribute('data-shown');
			shot.time = 0;
			shot.checks = [];
		}
		for (const order of orders) {
			order.setAttribute('aria-pressed', 'false');
			order.removeAttribute('data-checked');
		}
		for (const brief of strip.querySelectorAll('details')) brief.open = false;
		line.textContent = question;
		nextPanel = 0;
		sync();
	});
}
