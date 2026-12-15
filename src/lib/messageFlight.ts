type Pen = CanvasRenderingContext2D;
type Point = [number, number];
type Vertex = [number, number, number];
const {sin, cos} = Math;

// The first two coordinates locate each fold in the original illustration.
// The third measures depth towards the viewer. Adjacent faces share vertices.
const folds: Vertex[] = [
	[1382, 170, 0], // nose
	[218, 397, -230],
	[420, 302, -263.5],
	[462, 472, -20],
	[469, 683, -45], // keel
	[568, 544, 55],
	[786, 774, 275],
];
export const faces = [
	[0, 1, 2],
	[0, 3, 1],
	[0, 4, 3],
	[0, 5, 4],
	[0, 6, 5],
] as const;

// Steering is normalized to the contact section. No clock drives the pose.
export function projectPlane(horizontal: number, vertical: number, thrust: number) {
	const pitch = 0.145 * vertical - 0.07 * horizontal;
	const bank = 0.3 * horizontal + 0.08 * vertical;
	const yaw = 0.17 * horizontal;
	const size = 0.89 + 0.018 * thrust;
	const x = 790 + 111 * horizontal;
	const y = 483 + 75 * vertical;
	const angle = pitch - 0.38;
	const points = folds.map(([u, v, z]): Point => {
		const length = (u - 800) * cos(0.38) - (v - 460) * sin(0.38);
		const span = (u - 800) * sin(0.38) + (v - 460) * cos(0.38);
		const wing = span * cos(bank) - z * sin(bank);
		const depth = span * sin(bank) + z * cos(bank);
		const forward = length * cos(yaw) + depth * sin(yaw);
		return [x + size * (forward * cos(angle) - wing * sin(angle)), y + size * (forward * sin(angle) + wing * cos(angle))];
	});
	return {points, bank, angle, size};
}

// Solve the affine texture coordinates of a rigid, orthographically projected facet.
function facet(c: Pen, image: HTMLImageElement, points: Point[], [a, b, d]: readonly number[], light: number) {
	const [u, v] = folds[a];
	const ux = folds[b][0] - u,
		uy = folds[b][1] - v;
	const vx = folds[d][0] - u,
		vy = folds[d][1] - v;
	const det = ux * vy - uy * vx;
	const [x, y] = points[a];
	const dx = points[b][0] - x,
		dy = points[b][1] - y;
	const ex = points[d][0] - x,
		ey = points[d][1] - y;
	c.save();
	c.translate(x, y);
	c.transform((dx * vy - ex * uy) / det, (dy * vy - ey * uy) / det, (ex * ux - dx * vx) / det, (ey * ux - dy * vx) / det, 0, 0);
	c.translate(-u, -v);
	c.beginPath();
	c.moveTo(u, v);
	c.lineTo(folds[b][0], folds[b][1]);
	c.lineTo(folds[d][0], folds[d][1]);
	c.closePath();
	c.clip();
	c.drawImage(image, 0, 0);
	if (light > 0) {
		c.globalCompositeOperation = 'lighter';
		c.globalAlpha = light;
		c.drawImage(image, 0, 0);
	} else {
		c.fillStyle = 'rgba(11,3,7,' + -light + ')';
		c.fill();
	}
	c.restore();
}

function glow(c: Pen, [x, y]: Point, r: number, color: string) {
	const g = c.createRadialGradient(x, y, 0, x, y, r);
	g.addColorStop(0, color);
	g.addColorStop(0.26, '#ff63053d');
	g.addColorStop(1, '#ff320000');
	c.fillStyle = g;
	c.fillRect(x - r, y - r, 2 * r, 2 * r);
}

// Extract just the fire behind the keel. Fade it along the direction of
// travel so none of the rectangular source edges show during a bank.
function exhaust(image: HTMLImageElement) {
	const layer = document.createElement('canvas');
	layer.width = 455;
	layer.height = 536;
	const c = layer.getContext('2d')!;
	c.translate(0, -488);
	c.drawImage(image, 0, 0);
	c.globalCompositeOperation = 'destination-in';
	const plume = c.createRadialGradient(330, 705, 65, 330, 705, 320);
	plume.addColorStop(0, '#fff');
	plume.addColorStop(1, '#fff0');
	c.fillStyle = plume;
	c.fillRect(0, 488, 455, 536);
	const fade = c.createLinearGradient(340, 660, 410, 730);
	fade.addColorStop(0, '#fff');
	fade.addColorStop(1, '#fff0');
	c.fillStyle = fade;
	c.fillRect(0, 488, 455, 536);
	return layer;
}

function wake(c: Pen, fire: HTMLCanvasElement, points: Point[], angle: number, size: number, time: number, thrust: number) {
	const [kx, ky] = points[4];
	const [wx, wy] = points[3];
	const direction = angle + 0.38 + 0.07 * sin(time * 1.52);
	const stretch = size * (1 + 0.29 * thrust + 0.065 * sin(time * 5));
	c.save();
	c.translate(kx, ky);
	// Align the mouth of the exhaust with the moving fold. Its far end
	// trails the turn instead of rotating rigidly with the wing.
	c.transform(stretch * cos(direction), stretch * sin(direction), (kx - wx) / 211, (ky - wy) / 211, 0, 0);
	c.globalAlpha = 0.9 + 0.1 * sin(time * 7);
	c.drawImage(fire, -455, -195);
	c.restore();

	// A thinner, slower wisp rolls off the near wingtip.
	c.save();
	c.translate(...points[6]);
	c.rotate(direction + 0.13 * sin(time * 1.27));
	c.scale(stretch * 0.9, size * 0.52);
	c.globalAlpha = 0.48 + 0.12 * sin(time * 3.2) + 0.16 * thrust;
	c.drawImage(fire, -455, -195);
	c.restore();

	// Streams are emitted in the local flight direction. Further downstream
	// the flow lags the turns, with embers peeling away from each wing.
	c.save();
	c.globalCompositeOperation = 'lighter';
	const speed = time * 1.44;
	for (const i of [3, 4, 6]) {
		const [x, y] = points[i];
		const power = i === 4 ? 1 : 0.34;
		const bend = 76 * cos(time * 1.27);
		c.save();
		c.translate(x, y);
		c.rotate(angle);
		c.scale(size, size);
		const flame = c.createLinearGradient(0, 0, -580, 0);
		flame.addColorStop(0, '#ffeb94');
		flame.addColorStop(0.18, '#ff7106');
		flame.addColorStop(1, '#ff300000');
		c.strokeStyle = flame;
		c.lineCap = 'round';
		for (let j = 0; j < 12; j++) {
			c.beginPath();
			c.moveTo(0, 0);
			for (let k = 1; k <= 28; k++) {
				const d = k / 28;
				const ripple = sin(d * 13 - speed * 4 + j * 0.48) * 15 + sin(d * 23 - speed * 8 + j * 4) * 6;
				c.lineTo(-d * 580, d * (ripple + (j - 5) * 7 + bend * d));
			}
			c.globalAlpha = (j < 4 ? 0.028 : 0.112) * power * (1 + thrust);
			c.lineWidth = j < 4 ? 38 : 1.6 + (j % 4);
			c.stroke();
		}
		for (let j = 1; j <= 36; j++) {
			const f = (speed * (1 + (j % 4) * 0.19) + j * 0.371 + i) % 1;
			const pos = -f * 800;
			const h = (sin(j * 754) * 118 + 30 * sin(j * 7 + time * 3)) * f + bend * f * f;
			c.fillStyle = j % 3 ? '#ff540c' : '#ffb548';
			c.globalAlpha = (1 - f) * 0.9;
			c.fillRect(pos, h, 2 + (j % 7) * 1.6, 1 + (j % 3));
		}
		c.restore();
	}
	c.restore();
}

function render(c: Pen, image: HTMLImageElement, fire: HTMLCanvasElement, pose: ReturnType<typeof projectPlane>, time: number, thrust: number) {
	const {points, angle, bank, size} = pose;
	c.setTransform(c.canvas.width / 1536, 0, 0, c.canvas.height / 1024, 0, 0);
	c.clearRect(0, 0, 1536, 1024);
	wake(c, fire, points, angle, size, time, thrust);
	const hot = 0.08 + 0.07 * sin(time * 4) + 0.24 * thrust;
	const illumination = [bank * 0.52, bank * 0.52, hot, hot, -bank * 0.42];
	faces.forEach((face, i) => facet(c, image, points, face, illumination[i]));
	c.save();
	c.globalCompositeOperation = 'lighter';
	for (const i of [2, 3, 4, 5, 6]) {
		c.beginPath();
		c.moveTo(...points[0]);
		c.lineTo(...points[i]);
		c.lineWidth = i === 3 || i === 5 ? 2.3 : 1.2;
		c.strokeStyle = i === 2 ? '#ffdbb486' : '#ff7313d9';
		c.stroke();
	}
	glow(c, points[0], 53 + 38 * thrust, '#fffada');
	glow(c, points[4], 120 + 55 * thrust, '#ffac34b0');
	glow(c, points[3], 47, '#ffa32b99');
	c.restore();
}

export function flyMessage(section: HTMLElement) {
	const canvas = section.querySelector('canvas')!;
	const image = section.querySelector('img')!;
	const c = canvas.getContext('2d');
	if (!c) return;
	const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
	let fire: HTMLCanvasElement | undefined;
	let x = 0, y = 0, toX = 0, toY = 0, throttle = 0, phase = 0;
	let frame = 0, last = 0, visible = false;

	const draw = (now: number) => {
		const dt = last ? Math.min(0.06, (now - last) / 1000) : 1 / 60;
		last = now;
		const ease = 1 - Math.exp(-dt * 8);
		const distance = Math.hypot(toX - x, toY - y);
		x += (toX - x) * ease;
		y += (toY - y) * ease;
		throttle += (Math.min(1, distance * 2.8) - throttle) * ease;
		phase += dt * throttle * 2.2;
		render(c, image, fire ??= exhaust(image), projectPlane(x, y, throttle), phase, throttle);
		frame = distance > .001 || throttle > .004 ? requestAnimationFrame(draw) : 0;
	};
	function sync() {
		cancelAnimationFrame(frame);
		frame = last = 0;
		const animated = !reduced.matches && image.complete && image.naturalWidth > 0;
		canvas.hidden = !animated;
		image.style.visibility = animated ? 'hidden' : '';
		if (animated && visible && !document.hidden) frame = requestAnimationFrame(draw);
	}
	section.addEventListener('pointermove', event => {
		if (!visible || canvas.hidden || document.hidden) return;
		const box = section.getBoundingClientRect();
		toX = Math.max(-1, Math.min(1, (event.clientX - box.left) * 2 / box.width - 1));
		toY = Math.max(-1, Math.min(1, (event.clientY - box.top) * 2 / box.height - 1));
		if (!frame) sync();
	});
	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		sync();
	}).observe(canvas.parentElement!);
	new ResizeObserver(([entry]) => {
		const w = Math.min(1536, Math.round(entry.contentRect.width * Math.min(2, devicePixelRatio)));
		if (!w || canvas.width === w) return;
		canvas.width = w;
		canvas.height = Math.round(w / 1.5);
		sync();
	}).observe(canvas.parentElement!);
	image.addEventListener('load', sync);
	reduced.addEventListener('change', sync);
	document.addEventListener('visibilitychange', sync);
}
