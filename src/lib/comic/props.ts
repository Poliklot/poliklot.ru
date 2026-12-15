// Stage coordinates are in inked panel units. Each prop has a local origin so
// the drawings of the hands can meet its actual contact point.
type Pen = CanvasRenderingContext2D;
export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export function ease(x: number) {
	const u = clamp(x);
	return u * u * (3 - 2 * u);
}

function polygon(c: Pen, color: string | CanvasGradient, ...xy: number[]) {
	c.beginPath();
	c.moveTo(xy[0], xy[1]);
	for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
	c.closePath();
	c.fillStyle = color;
	c.fill();
}

function box(c: Pen, x: number, y: number, w: number, h: number, r: number, color: string | CanvasGradient) {
	c.fillStyle = color;
	c.beginPath();
	c.roundRect(x, y, w, h, r);
	c.fill();
}

function wash(c: Pen, height: number, ...colors: string[]) {
	const g = c.createLinearGradient(0, -height, 0, height);
	colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
	return g;
}

// Broken highlights and hatched edges keep the screen and paper in the same
// printing style as the character cels.
function etching(c: Pen, x: number, y: number, width: number, height: number) {
	c.save();
	c.beginPath();
	c.rect(x, y, width, height);
	c.clip();
	c.lineWidth = 0.85;
	c.strokeStyle = '#5323284a';
	c.beginPath();
	for (let i = 0; i < width + height; i += 3.5) {
		const u = i / width;
		const length = Math.max(0, 1 - u * 2) * height * 0.52 + 6 + 3 * Math.sin(i * 12);
		c.moveTo(x + i, y + height);
		c.lineTo(x + i - length, y + height - length);
	}
	c.stroke();
	c.restore();
}

export function light(c: Pen, x: number, y: number, radius: number, color: string) {
	const g = c.createRadialGradient(x, y, 0, x, y, radius);
	g.addColorStop(0, color);
	g.addColorStop(1, 'transparent');
	c.fillStyle = g;
	c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function label(c: Pen, text: string, x: number, y: number, size: number, color = '#241622') {
	c.fillStyle = color;
	c.font = '850 ' + size + 'px Onest, sans-serif';
	c.fillText(text, x, y);
}

const mint = '#7effd3';

function check(c: Pen, x: number, y: number, ok: boolean, color: string) {
	c.save();
	c.translate(x, y);
	c.strokeStyle = color;
	c.lineWidth = 8;
	c.lineCap = 'round';
	c.lineJoin = 'round';
	c.beginPath();
	if (ok) {
		c.moveTo(-16, -1);
		c.lineTo(-5, 10);
		c.lineTo(17, -13);
	} else {
		c.moveTo(-12, -12);
		c.lineTo(12, 12);
		c.moveTo(12, -12);
		c.lineTo(-12, 12);
	}
	c.stroke();
	c.restore();
}

// The leading edge advances in short feeds, clipped to the output slot in the painting.
export function printReceipt(c: Pen, en: boolean, t: number, clock: number) {
	const progress = ease((t - 0.05) / 1.2);
	const feed = progress * 237 - 1.6 * Math.sin(progress * 22 * Math.PI);
	c.save();
	light(c, 545, 339, 25 + 8 * Math.sin(clock * 4), '#96ff32bc');
	c.translate(387, 284);
	c.beginPath();
	c.rect(-200, -300, 400, 300);
	c.clip();
	c.translate(0, -feed);
	c.rotate(-0.021 + 0.012 * Math.sin(2.4 * clock));
	c.beginPath();
	c.moveTo(-150, 281);
	c.lineTo(-150, 0);
	for (let i = 0; i < 30; i++) {
		c.lineTo(-145 + i * 10, 5);
		c.lineTo(-140 + i * 10, 0);
	}
	c.lineTo(150, 281);
	c.closePath();
	c.fillStyle = wash(c, 260, '#ffe9b7', '#fff6da', '#cf9162');
	c.fill();
	etching(c, -150, 6, 300, 239);
	c.textAlign = 'center';
	label(c, en ? 'Receipt #42' : 'Чек № 42', 0, 80, en ? 43 : 48);
	label(c, en ? 'Latte    250 ₽' : 'Латте    250 ₽', 0, 137, 32);
	for (let i = 0; i < 44; i++) box(c, -109 + 5 * i, 166, i % 4 === 0 ? 2 : 4, 36, 0, '#2d1f24');
	c.restore();
}

// The same brass lens identifies an agent in the workbench, review and retest.
// The outer vanes, shutter and pupil have independent pivots.
export function agent(c: Pen, x: number, y: number, size: number, color: string, t: number, aim: number) {
	c.save();
	c.translate(x, y + 9 * Math.sin(t * 2.4));
	c.scale(size / 200, size / 200);
	c.rotate(0.06 * Math.sin(2.1 * t) - 0.1);
	const steel = wash(c, 97, '#ffe4a0', '#8e4a31', '#1d182d', '#16152a', '#b75527', '#ffcc75');
	const ink = '#100d1c';
	light(c, 0, 0, 195, color + '88');
	for (const side of [-1, 1]) {
		c.save();
		c.scale(side, 1);
		c.rotate(0.09 * Math.sin(3 * t + side));
		for (let i = 0; i < 3; i++) {
			polygon(c, ink, 61, -48, 166, -87, 130, -15, 80, 20);
			polygon(c, steel, 73, -47, 159, -80, 119, -13, 77, 7);
			polygon(c, ink, 87, -29, 151, -73, 110, -8, 76, 2);
			polygon(c, color, 129, -62, 153, -79, 91, -52, 94, -47);
			c.rotate(0.46);
			c.scale(0.84, 0.84);
		}
		c.restore();
	}
	function disc(radius: number, fill: string | CanvasGradient) {
		c.beginPath();
		c.arc(0, 0, radius, 0, Math.PI * 2);
		c.fillStyle = fill;
		c.fill();
	}
	disc(101, ink);
	disc(96, steel);
	c.save();
	c.rotate(0.32 * Math.sin(t * 0.73));
	for (let i = 0; i < 12; i++) {
		c.rotate(Math.PI / 6);
		polygon(c, ink, 60, 0, 97, -3, 97, 1);
		box(c, 83, 15, 7, 7, 3, ink);
		box(c, 83, 15, 5, 4, 2, '#ffd991');
	}
	c.restore();
	disc(82, ink);
	disc(76, color);
	disc(72, steel);
	disc(64, ink);
	// Nine shutter blades close over the lens. The pupil and its reflection
	// keep their shape behind the shrinking aperture.
	const phase = ((t + 0.5) % 4.1) - 0.5;
	const shut = ease((phase + 0.16) / 0.16) - ease((phase - 0.03) / 0.24);
	c.save();
	c.rotate(t * 0.17 + shut * 0.48);
	for (let i = 0; i < 9; i++) {
		c.rotate((2 * Math.PI) / 9);
		polygon(c, '#404259', 60, -12, 57, 20, 7 - 14 * shut, 39 - 34 * shut, 43 - 39 * shut, 12);
		polygon(c, '#8897ae', 60, -12, 57, 20, 53 - 49 * shut, 21 - 15 * shut);
	}
	c.restore();
	if (shut > 0) {
		c.beginPath();
		const radius = 72 - 67 * shut;
		for (let i = 0; i < 9; i++) {
			const angle = t * 0.17 + shut * 0.48 + (i * Math.PI * 2) / 9;
			c.lineTo(radius * Math.cos(angle), radius * Math.sin(angle));
		}
		c.clip();
	}
	c.translate(10 + Math.sin(t * 1.9) * 4, aim * 12 + Math.cos(t * 2.7) * 5);
	disc(48, ink);
	disc(41, color);
	disc(35, ink);
	disc(18, color);
	light(c, 0, 0, 78, color + 'aa');
	disc(9, '#fffae5');
	c.beginPath();
	c.ellipse(-18, -24, 17, 7, -0.65, 0, Math.PI * 2);
	c.fillStyle = '#fffbec';
	c.fill();
	c.restore();
}

// Three parallel assignments, drawn as the connector, recovered paper trail and test run.
export function connect(c: Pen, t: number, color: string) {
	const snap = ease((t - 0.18) * 1.6);
	for (const side of [-1, 1]) {
		c.save();
		c.scale(side, 1);
		c.translate(45 * (1 - snap), 0);
		const copper = wash(c, 53, '#ffd794', '#ae633e', '#241b29', '#ef953e');
		box(c, 72, -21, 175, 42, 10, '#100d17');
		box(c, 72, -7, 175, 9, 2, '#ff873e');
		if (side < 0) for (const dy of [-23, -4, 15]) box(c, -51, dy, 58, 8, 2, '#ffdca1');
		box(c, 0, -59, 108, 118, 10, '#110f1b');
		box(c, 4, -54, 98, 108, 7, copper);
		for (let i = 0; i < 4; i++) box(c, 49 + i * 12, -51, 8, 102, 3, '#211724');
		box(c, 12, -53, 18, 106, 4, snap === 1 ? color : '#381934');
		c.restore();
	}
	light(c, 0, 0, 165, color + (snap === 1 ? '88' : '27'));
	if (snap === 1) {
		const burst = ease((t - 0.8) * 2);
		c.save();
		c.globalAlpha = 1 - burst;
		for (let i = 0; i < 13; i++) {
			c.rotate(2.4);
			polygon(c, color, 0, 28, 6, 36, 0, 120 + burst * 94);
		}
		c.restore();
	}
}

export function records(c: Pen, en: boolean, t: number, tests: boolean) {
	c.save();
	const u = ease(t / 1.65);
	for (let i = tests ? 0 : 4; i >= 0; i--) {
		c.save();
		c.rotate((i - 1) * 0.119 * u);
		c.translate(i * 6, i ? 4 * i : (1 - u) * 108);
		box(c, -156, -104, 312, 208, 6, '#160d16');
		box(c, -150, -98, 300, 196, 3, wash(c, 110, '#fff7dd', '#ffc471'));
		etching(c, -150, -98, 300, 196);
		if (!i && tests) {
			for (let j = 0; j < 2; j++) {
				const y = -29 + j * 77;
				box(c, -129, y - 32, 49, 49, 4, '#342537');
				if (t > 0.48 + j * 0.55) check(c, -103, y - 7, true, mint);
				label(c, (en ? ['Purchase', 'Refund'] : ['Покупка', 'Возврат'])[j], -66, y + 4, 38);
			}
		} else if (!i) {
			c.textAlign = 'center';
			label(c, String(Math.round(1842 * u)), 0, 4, 76);
			for (let j = 0; j < 43; j++) box(c, -106 + 5 * j, 29, j % 3 ? 4 : 2, 38, 0, '#2b1d29');
		}
		c.restore();
	}
	c.restore();
}

export function reconciliation(c: Pen, en: boolean, t: number) {
	c.save();
	c.translate(392, 211);
	const u = ease(t / 1.25);
	c.textAlign = 'center';
	label(c, Math.floor(1842 * u) + ' / 1842', 0, -32, 88, '#fff3d0');
	box(c, -251, 2, 502, 12, 4, '#4e4756');
	box(c, -251, 2, 502 * u, 12, 4, mint);
	if (u === 1) {
		check(c, -130, 78, true, mint);
		label(c, en ? '0 duplicates' : '0 дублей', 37, 94, 46, mint);
	}
	c.restore();
}

export function rollout(c: Pen, w: number, t: number) {
	const points = [
		[0.12, 270],
		[0.24, 207],
		[0.35, 294],
		[0.48, 236],
		[0.6, 299],
		[0.74, 227],
		[0.88, 277],
		[0.8, 351],
		[0.61, 364],
		[0.45, 349],
		[0.26, 366],
		[0.1, 350],
	];
	c.save();
	c.lineWidth = 4;
	c.strokeStyle = '#ffdd96';
	for (const [i, [px, py]] of points.entries()) {
		const progress = ease(i === 0 ? t * 3 : (t - 0.85 - i * 0.108) * 6);
		if (!progress) break;
		const x = px * w;
		if (i) {
			const [ax, ay] = points[i - 1];
			const length = Math.hypot(x - ax * w, py - ay);
			const edge = 30 / length;
			c.beginPath();
			c.moveTo(ax * w + (x - ax * w) * edge, ay + (py - ay) * edge);
			c.lineTo(ax * w + (x - ax * w) * Math.max(edge, progress), ay + (py - ay) * Math.max(edge, progress));
			c.stroke();
		}
		c.save();
		c.translate(x, py);
		c.scale(progress, progress);
		box(c, -30, -30, 60, 60, 30, '#130e20');
		box(c, -26, -26, 52, 52, 26, '#ffb343');
		box(c, 4, -8, 16, 16, 8, '#25131e');
		box(c, 6, -4, 10, 8, 4, '#ffb343');
		box(c, -14, -10, 26, 21, 5, '#25131e');
		box(c, -17, 13, 35, 3, 1, '#25131e');
		c.restore();
	}
	c.restore();
}

type Receipt = 'missing' | 'ready' | 'pending' | 'download';
export function order(c: Pen, en: boolean, number: 42 | 79, state: Receipt, t: number) {
	c.save();
	c.rotate(-0.045);
	box(c, -186, -144, 383, 310, 26, '#0b0810b0');
	box(c, -187, -153, 374, 300, 24, '#0d101b');
	box(c, -182, -149, 364, 288, 20, wash(c, 147, '#c8d3e2', '#252936', '#bf845f'));
	box(c, -177, -143, 354, 276, 17, '#121423');
	box(c, -160, -127, 320, 240, 6, wash(c, 132, '#fffae9', '#ffddaa'));
	etching(c, -160, -126, 320, 238);
	c.textAlign = 'center';
	label(c, state === 'pending' ? (en ? 'My orders' : 'Мои заказы') : (en ? 'Order #' : 'Заказ № ') + number, 0, -68, 37);
	const missing = state === 'missing';
	const pending = state === 'pending';
	const show = state === 'ready';
	if (show) {
		label(
			c,
			number === 42 ? (en ? 'Latte   250 ₽' : 'Латте   250 ₽') : en ? 'Espresso   150 ₽' : 'Эспрессо   150 ₽',
			0,
			-14,
			31,
		);
	} else {
		for (let i = 0; i < 2; i++) box(c, -109, -41 + i * 22, 215 - i * 85, 8, 2, '#98634e7d');
	}
	const top = 25;
	box(c, -139, top, 278, 67, 12, missing ? '#9b251b' : pending ? '#e7bd87' : show ? '#076452' : '#ff7829');
	const text = missing
		? en
			? 'No receipt'
			: 'Нет чека'
		: pending
			? en
				? 'Select an order'
				: 'Выбрать заказ'
			: show
				? (en ? 'Receipt' : 'Чек') + ' PDF'
				: en
					? 'Download'
					: 'Скачать чек';
	label(c, text, missing || show ? 22 : 0, top + 44, 30, show || missing ? '#fffbd9' : '#2e1728');
	if (missing || show) {
		check(c, -95, top + 34, show, show ? mint : '#ffcf9f');
		light(c, -95, top + 34, 74 + 7 * Math.sin(t * 3), missing ? '#ff643334' : '#98ffdc2f');
	}
	polygon(c, '#ffffff15', -9, -127, 49, -127, -81, 112, -139, 112);
	polygon(c, '#ffffff52', 56, -127, 61, -127, -69, 112, -74, 112);
	box(c, -39, 122, 78, 3, 2, '#e1d3cb');
	c.restore();
}

export function guide(c: Pen, en: boolean, t: number) {
	const angle = Math.PI * ease((t - 0.12) / 1.14);
	c.save();
	c.rotate(0.12);
	box(c, -161, -118, 328, 244, 6, '#562418');
	for (const x of [-159, 1]) box(c, x, -117, 158, 234, 4, wash(c, 118, '#fff9d8', '#ffce92'));
	c.textAlign = 'center';
	label(c, en ? 'Orders' : 'Заказы', -80, -54, 29);
	label(c, en ? 'Receipt' : 'Чек', 81, -54, 29);
	for (const x of [-141, 19]) for (let i = 0; i < 3; i++) box(c, x, -28 + i * 21, i === 2 ? 80 : 116, 7, 3, '#905539');
	box(c, 19, 45, 119, 42, 7, '#ff7925');
	label(c, en ? 'Download' : 'Скачать', 78, 73, 21);
	c.scale(Math.cos(angle), 1);
	box(c, 0, -117, 159, 234, 4, wash(c, 117, '#ffbe53', '#ff5729'));
	if (angle < Math.PI / 2) label(c, 'PDF', 79, 11, 45);
	else {
		c.scale(-1, 1);
		label(c, en ? 'Orders' : 'Заказы', -80, -54, 29);
		for (let i = 0; i < 5; i++) box(c, -141, -27 + i * 21, i === 4 ? 86 : 118, 8, 3, '#54251d');
	}
	c.restore();
}
