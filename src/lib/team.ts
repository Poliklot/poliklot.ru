type Point = {x: number; y: number};
type Art = Point & {size: number};

// The waypoints follow the three bright crowns in chorus.webp. The original
// square is centred inside a responsive box with background-size: contain.
export function taskPath(art: Art, width: number, height: number, end: Point, index: number, mobile: boolean) {
	const at = (x: number, y: number) => ({x: art.x + x * art.size, y: art.y + y * art.size});
	const xy = (p: Point) => p.x + ',' + p.y;
	const curve = (a: Point, b: Point, c: Point) => ' C' + xy(a) + ' ' + xy(b) + ' ' + xy(c);
	const upper = {...at(.18, .124), face: 0};
	const lower = {...at(.17, .457), face: 1};
	const lead = {...at(.594, .19), face: 2};
	const below = index % 2 === 1;
	const lane = Math.sin((index + 1) * 2.3);
	const spread = lane * .07;
	const edge = mobile ? at(0, .98).y : height;
	const inset = Math.min(edge * .075, width * (mobile ? .058 : .042));
	const band = (scale: number) => below ? edge - inset * scale : (mobile ? art.y : 0) + inset * scale;
	const start = band(1 + lane * .72);
	const fork = band(1 + lane * .08);
	const y = band(1 - lane * .58);
	const checkpoints: string[] = [];
	// Incoming branches meet above/below the copy, then fan out into the art.
	let d = 'M' + (width + 12) + ',' + start;
	d += curve({x: width * .84, y: start}, {x: width * .83, y: fork}, {x: width * .7, y: fork});
	if (!mobile) {
		d += curve({x: width * .56, y: fork}, {x: width * .53, y}, {x: width * .38, y});
	}
	if (below) {
		d += mobile
			? curve({x: width * .58, y: fork}, {x: width * .47, y}, at(.59, .87 + spread))
			: curve({x: width * .32, y}, at(.66, .91 + spread), at(.59, .87 + spread));
		d += curve(at(.29 + spread, .73), at(.41, .47 + spread), lower);
		checkpoints.push(d);
		d += curve(at(.29 + spread, .35), at(.39 + spread, .18), upper);
		checkpoints.push(d);
		d += curve(at(.26, .04 + spread), at(.42, .09 + spread), lead);
	} else {
		d += curve(mobile ? {x: width * .56, y: fork} : {x: width * .29, y}, at(.45, .024 + spread * .65), upper);
		checkpoints.push(d);
		d += curve(at(.49 + spread, .18), at(.31, .35 + spread), lower);
		checkpoints.push(d);
		d += curve(at(.36, .399 + spread), at(.39 + spread, .232), lead);
	}
	checkpoints.push(d);
	if (mobile) {
		const foot = at(.22, .92);
		d += curve(at(.14, .44 + spread), at(.94, .74 + spread), foot);
		d += curve({x: end.x, y: foot.y + 9}, {x: end.x, y: foot.y + 21}, {x: end.x, y: foot.y + 68});
		d += ' L' + xy(end);
	} else if (below) {
		d += curve(at(.23, .36 + spread), at(.59, .64 + spread), end);
	} else {
		d += curve(at(.79, .04 + spread), {x: end.x - 26, y: end.y - 98 + 40 * lane}, end);
	}
	return {d, checkpoints, stops: below ? [lower, upper, lead] : [upper, lower, lead]};
}

// One clock drives the file, the light on the portrait and its reply.
// Times are relative to the first agent receiving the file, in seconds.
const beat = 2.25;
const delivery = 3 * beat;
const finish = delivery + 1.35;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

export function teamTiming(count: number, compact: boolean) {
	// On narrow screens only one agent speaks at a time.
	const interval = compact ? delivery : 5.3;
	const period = interval * count;
	const approach = period - finish;
	return {
		approach,
		age(elapsed: number, index: number) {
			// Start at "Payment", with the preceding job already at review.
			return (elapsed + period + (1 - index) * interval + approach) % period - approach;
		},
	};
}

export function relay(age: number, approach: number, distances: number[]) {
	if (age < 0) {
		// Leave room for the previous handoff, then accelerate into the first stop.
		const progress = .92 * (1 + age / approach) + .08 * clamp(1 + age / 1.35) ** 2;
		return {distance: distances[0] * progress, stage: -1, speaking: false, delivered: false};
	}
	if (age >= delivery) return {distance: 1, stage: 3, speaking: false, delivered: true};

	const stage = Math.floor(age / beat);
	const local = age - stage * beat;
	const t = clamp((local - 1.15) / (beat - 1.15));
	const distance = distances[stage] + (distances[stage + 1] - distances[stage]) * t * t * (3 - 2 * t);
	return {distance, stage, speaking: local < 1.92, delivered: false};
}

export function startTeam(root: HTMLElement) {
	const flow = root.querySelector<HTMLElement>('.flow')!;
	const art = root.querySelector<HTMLElement>('.team-art')!;
	const faces = art.querySelectorAll<HTMLElement>('.face');
	const human = root.querySelector<HTMLElement>('.responsibility-split h3')!;
	const arrival = flow.querySelector<HTMLElement>('.arrival')!;
	const jobs = Array.from(flow.querySelectorAll<HTMLElement>('.job'), el => {
		const button = el.querySelector('button')!;
		return {
			el, button, tint: el.style.getPropertyValue('--tint'),
			thread: el.querySelector<SVGPathElement>('.thread')!,
			trail: el.querySelector<SVGPathElement>('.trail')!,
			stops: el.querySelectorAll<HTMLElement>('.stop'),
			distances: [] as number[], faces: [] as number[],
		};
	});
	const small = matchMedia('(max-width: 48rem)');
	const reduced = matchMedia('(prefers-reduced-motion: reduce)');
	let count = 0;
	let timing = teamTiming(jobs.length, false);
	let pinned: HTMLButtonElement | null = null;
	let selected: HTMLButtonElement | null = null;
	let visible = false;
	let elapsed = 0;
	let preview = 0;
	let frame = 0;
	let last = 0;

	function layout() {
		const box = flow.getBoundingClientRect();
		const picture = art.getBoundingClientRect();
		const target = human.getBoundingClientRect();
		const size = Math.min(picture.width, picture.height);
		const square = {
			x: picture.left - box.left + (picture.width - size) / 2,
			y: picture.top - box.top + (picture.height - size) / 2,
			size,
		};
		const end = {
			x: Math.max(6, target.left - box.left - (small.matches ? 10 : 18)),
			y: target.top - box.top + target.height / 2,
		};
		art.style.setProperty('--portrait-size', size + 'px');
		arrival.style.left = end.x + 'px';
		arrival.style.top = end.y + 'px';
		count = small.matches ? 10 : jobs.length;
		timing = teamTiming(count, small.matches || size < 500);
		const measure = document.createElementNS('http://www.w3.org/2000/svg', 'path');
		const length = (d: string) => {
			measure.setAttribute('d', d);
			return measure.getTotalLength();
		};
		jobs.forEach((job, i) => {
			const {el, thread, trail, stops} = job;
			el.hidden = i >= count;
			if (el.hidden) return;
			const path = taskPath(square, box.width, box.height, end, i, small.matches);
			const total = length(path.d);
			job.distances = [...path.checkpoints.map(d => length(d) / total), 1];
			job.faces = path.stops.map(point => point.face);
			el.style.setProperty('--route', 'path("' + path.d + '")');
			el.style.setProperty('--phase', String(-i / count));
			thread.setAttribute('d', path.d);
			trail.setAttribute('d', path.d);
			stops.forEach((stop, j) => {
				stop.style.setProperty('--x', path.stops[j].x + 'px');
				stop.style.top = path.stops[j].y + 'px';
			});
		});
		if (pinned?.parentElement?.hidden) pinned = null;
		if (selected?.parentElement?.hidden) highlight(pinned);
		sync();
	}

	function draw() {
		const lights: string[] = ['', '', ''];
		let received = false;
		for (let i = 0; i < count; i++) {
			const job = jobs[i];
			const {button, distances, el, stops, trail} = job;
			const focused = button === selected;
			const age = timing.age(elapsed, i);
			const ambient = relay(age, timing.approach, distances);
			const state = focused ? relay(preview - 1, 1, distances) : ambient;
			const foreground = !reduced.matches && (!selected || focused);
			const passing = !reduced.matches && (focused || age >= -1.35) && !state.delivered;
			// Keep just the selected hit target under the pointer during its replay.
			if (!focused || !button.style.offsetDistance || reduced.matches) {
				const distance = reduced.matches ? (i + .66) / count : ambient.distance;
				button.style.offsetDistance = distance * 100 + '%';
			}
			el.toggleAttribute('data-passing', passing);
			el.toggleAttribute('data-delivered', !reduced.matches && ambient.delivered);
			if (foreground && state.speaking) lights[job.faces[state.stage]] = job.tint;
			if (focused) {
				stops.forEach((stop, j) => stop.toggleAttribute('data-speaking', foreground && state.speaking && j === state.stage));
			}
			if (foreground && state.delivered) received = true;
			if (passing || focused) trail.style.strokeDashoffset = String(35 - state.distance * 1000);
		}
		faces.forEach((face, i) => {
			if (lights[i]) face.style.color = lights[i];
			face.toggleAttribute('data-lit', !!lights[i]);
		});
		arrival.toggleAttribute('data-hit', received);
	}

	function tick(now: number) {
		const delta = last ? Math.min((now - last) / 1000, .1) : 0;
		last = now;
		elapsed += delta;
		if (selected) preview = (preview + delta) % (finish + 1);
		draw();
		frame = requestAnimationFrame(tick);
	}

	function sync() {
		cancelAnimationFrame(frame);
		last = 0;
		const running = visible && !document.hidden && !reduced.matches;
		flow.toggleAttribute('data-running', running);
		if (!count) return;
		draw();
		if (running) frame = requestAnimationFrame(tick);
	}

	function highlight(button: HTMLButtonElement | null) {
		const previous = selected;
		const from = previous?.style.offsetDistance;
		if (button !== selected) {
			if (button) {
				// The portrait already carries the stage labels. Only label files in the branches.
				const rect = button.getBoundingClientRect();
				const bounds = flow.getBoundingClientRect();
				if (rect.x < bounds.left + bounds.width * .42) delete button.dataset.caption;
				else button.dataset.caption = bounds.right - rect.right < 145 ? 'left' : 'right';
			}
			preview = 0;
			flow.querySelector('[data-speaking]')?.removeAttribute('data-speaking');
		}
		selected = button;
		if (button) human.dataset.task = button.querySelector('span')!.textContent;
		else delete human.dataset.task;
		for (const item of jobs) {
			item.el.toggleAttribute('data-lit', item.button === button);
			item.button.setAttribute('aria-pressed', String(item.button === pinned));
		}
		draw();
		// Rejoin the stream without sweeping backwards across the loop boundary.
		if (previous && previous !== selected && from && !reduced.matches) {
			const to = previous.style.offsetDistance;
			const gap = parseFloat(to) - parseFloat(from);
			if (gap > 0 && gap < 12) {
				previous.animate([{offsetDistance: from}, {offsetDistance: to}], {duration: 320, easing: 'ease-out'});
			} else if (gap) {
				previous.animate([{opacity: 0}, {opacity: .7}], 280);
			}
		}
	}
	for (const [i, {button}] of jobs.entries()) {
		button.addEventListener('pointermove', event => {
			if (event.pointerType === 'mouse' && button !== selected) highlight(button);
		});
		button.addEventListener('pointerleave', event => {
			if (event.pointerType === 'mouse') highlight(pinned);
		});
		button.addEventListener('click', () => {
			pinned = pinned === button ? null : button;
			highlight(pinned);
		});
		button.addEventListener('focus', () => highlight(button));
		button.addEventListener('blur', () => highlight(pinned));
		button.addEventListener('keydown', event => {
			const arrows: Record<string, number> = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1};
			if (!(event.key in arrows)) return;
			event.preventDefault();
			jobs[(i + arrows[event.key] + count) % count].button.focus({preventScroll: true});
		});
	}
	document.addEventListener('pointerdown', event => {
		if (pinned && !flow.contains(event.target as Node)) {
			pinned = null;
			highlight(null);
		}
	});
	document.addEventListener('keydown', event => {
		if (event.key === 'Escape') {
			pinned = null;
			highlight(null);
		}
	});

	flow.hidden = false;
	const resize = new ResizeObserver(layout);
	for (const element of [flow, art, human]) resize.observe(element);
	reduced.addEventListener('change', sync);
	document.addEventListener('visibilitychange', sync);
	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		sync();
	}).observe(root);
}
