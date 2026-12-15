// The cut lines and joints below use the original ink drawings' coordinates.
// A part turns about its own pivot. No interpolation between different faces.
type Pen = CanvasRenderingContext2D;
type Draw = () => void;
const {sin, cos} = Math;

function pivot(c: Pen, x: number, y: number, angle: number) {
	c.translate(x, y);
	c.rotate(angle);
	c.translate(-x, -y);
}

function piece(c: Pen, cut: string, draw: Draw, x = 0, y = 0, angle = 0) {
	c.save();
	if (angle) pivot(c, x, y, angle);
	c.clip(new Path2D(cut), 'evenodd');
	draw();
	c.restore();
}

function drawing(c: Pen, sheet: HTMLImageElement, index: number) {
	const inset = index < 3 ? 0 : 3;
	return () => c.drawImage(sheet, (index % 3) * 512, index < 3 ? 0 : 515, 512, 508 - inset, 0, inset, 512, 508 - inset);
}

function place(c: Pen, x: number, y: number, size: number, angle: number) {
	c.save();
	c.translate(x, y);
	c.rotate(angle);
	c.scale(size / 512, size / 512);
	c.translate(-256, -490);
}

// A soft breath with a longer exhale, and an occasional second, shorter blink.
function breath(t: number) {
	return sin(t * 1.95) + 0.23 * sin(t * 3.9 - 0.5);
}
function blink(t: number) {
	const u = t % 9.7;
	// A quick downstroke, a short contact and a slower recovery.
	function beat(peak: number, duration: number) {
		const delta = (u - peak) / duration;
		const f = Math.max(0, Math.min(1, delta < 0 ? 1 + delta / 0.1 : 1 - (delta - 0.024) / 0.162));
		return f * f * (3 - 2 * f);
	}
	return Math.max(beat(2.84, 1), beat(6.57, 1.04), 0.79 * beat(6.9, 0.8));
}

// Each pair of lid curves shares the two corners of the painted eye. The
// controls give the upper and lower height at each of the two handles.
type Eye = [number, number, number, number, number, number, number, number, number, number];
function lid(c: Pen, draw: Draw, eye: Eye, amount: number, tone: string, lashes = true) {
	if (amount <= 0) return;
	const [x, y, a, topA, lowerA, b, topB, lowerB, endX, endY] = eye;
	const upper = amount * 0.87;
	const lower = 1 - amount * 0.13;
	const ay = topA + (lowerA - topA) * upper;
	const by = topB + (lowerB - topB) * upper;
	const weight = Math.abs(endX - x) * 0.074;
	c.save();
	const shade = c.createLinearGradient(0, Math.min(topA, topB), 0, Math.max(lowerA, lowerB));
	shade.addColorStop(0, '#260f16');
	shade.addColorStop(0.64, tone);
	shade.addColorStop(1, '#59292c');
	c.globalAlpha = Math.min(1, amount * 4);
	c.fillStyle = shade;
	c.beginPath();
	c.moveTo(x, y);
	c.bezierCurveTo(a, topA - weight, b, topB - weight, endX, endY);
	c.bezierCurveTo(b, by, a, ay, x, y);
	c.moveTo(x, y);
	c.bezierCurveTo(a, lowerA, b, lowerB, endX, endY);
	c.bezierCurveTo(b, topB + (lowerB - topB) * lower, a, topA + (lowerA - topA) * lower, x, y);
	c.fill();
	// Carry the local halftone and skin colour up from just below the eye.
	c.save();
	c.clip();
	c.globalAlpha *= 0.4;
	c.translate(lashes && endX < x ? -57 : 0, -23);
	draw();
	c.restore();
	// Taper the ink at the tear duct, leaving the lash line full at the outer corner.
	c.fillStyle = '#180e15';
	c.beginPath();
	c.moveTo(x, y);
	c.bezierCurveTo(a, ay - weight * 0.28, b, by - weight * 0.77, endX, endY);
	c.bezierCurveTo(b, by + weight, a, ay + weight * 0.48, x, y);
	c.fill();
	if (lashes) {
		const direction = Math.sign(endX - x);
		c.lineCap = 'round';
		c.strokeStyle = '#1e0e14';
		for (let i = 0; i < 6; i++) {
			const u = 0.48 + 0.08 * i,
				v = 1 - u;
			const lx = v ** 3 * x + 3 * v * v * u * a + 3 * v * u * u * b + u ** 3 * endX;
			const ly = v ** 3 * y + 3 * v * v * u * ay + 3 * v * u * u * by + u ** 3 * endY;
			const length = weight * (0.88 + 0.11 * i);
			c.lineWidth = 0.4 * weight;
			c.beginPath();
			c.moveTo(lx, ly);
			c.quadraticCurveTo(
				lx + direction * length * 0.4,
				ly + length * (amount - 0.3),
				lx + direction * length,
				ly + length * (1.9 * amount - 1),
			);
			c.stroke();
		}
	}
	c.restore();
}

// Inked wisps follow the main mass of hair with increasing lag toward their ends.
function curl(c: Pen, x: number, y: number, angle: number, length: number, t: number, wind: number, color: string) {
	c.save();
	c.translate(x, y);
	c.rotate(angle);
	const drift = wind + 7 * sin(2.5 * t) + 4 * sin(t * 4.4 + 0.3);
	const tip = wind * 1.5 + 17 * sin(2.5 * t - 0.95) + 6 * sin(t * 4.4 - 0.5);
	for (let i = 0; i < 3; i++) {
		c.beginPath();
		c.moveTo(0, i * 1.3);
		c.bezierCurveTo(length * 0.26, -length * 0.22, length * 0.44, drift, length * 0.64, drift + i * 1.8);
		c.quadraticCurveTo(length, drift + 2 * i, length * 0.92, tip + length * 0.22 + i * 3);
		c.strokeStyle = i === 0 ? color : '#1c1019';
		c.lineWidth = i === 0 ? 1.25 : i === 1 ? 1.5 : 0.65;
		c.stroke();
	}
	c.restore();
}

// The neck always continues underneath the foreground collar. Only the
// outer locks of hair pivot separately, with the roots inside the dark hair.
const collar = 'M0 173H110Q193 182 272 248L259 270L277 287L285 277L428 365H512V508H0Z';
const smileCollar = 'M0 182H115Q195 190 272 254L259 274L274 288L281 279L428 365H512V508H0Z';

export function lead(c: Pen, sheet: HTMLImageElement, t: number, x: number, y: number, size: number, nod: number, smile = false) {
	const b = breath(t);
	place(c, x, y + b * 3, size, b * 0.009);
	const draw = drawing(c, sheet, smile ? 5 : 2);
	const tip = nod + 0.032 * sin(1.48 * t) + 0.014 * cos(3.21 * t);
	piece(c, 'M173 138L234 153L290 235L280 301L150 207Z', draw);
	c.save();
	pivot(c, 231, 184, tip);
	const flick = 0.064 * sin(2.84 * t - 0.8) + 0.04 * sin(4.5 * t) - tip * 0.16;
	if (smile) {
		piece(c, 'M365 23Q397 86 395 158L426 217H512V0H365Z', draw, 390, 85, flick);
		piece(c, 'M0 0H392Q428 113 411 184L423 230V279H289L263 241Q200 203 161 188L155 174L149 184L144 171L130 178H0Z', draw);
	} else {
		piece(c, 'M338 33Q384 78 381 138L394 192H512V0H338Z', draw, 365, 73, flick);
		piece(c, 'M0 0H364Q410 82 398 138L392 180V268H286L263 232Q205 198 159 181L156 166L151 177L147 164L134 170H0Z', draw);
		lid(c, draw, [353, 146, 354, 122, 151, 342, 125, 144, 335, 136], blink(t), '#b77650', false);
	}
	curl(c, 311, 40, 0.34, 124, t, -tip * 41, '#da8847');
	curl(c, 328, smile ? 92 : 68, 1.57, 89, t + 0.72, -tip * 32, '#bc6d42');
	curl(c, 210, 47, 2.96, 103, t + 1.6, tip * 36, '#915133');
	c.restore();
	piece(c, smile ? smileCollar : collar, draw);
	c.restore();
}

export function client(c: Pen, sheet: HTMLImageElement, t: number, x: number, y: number, size: number, happy: boolean) {
	const b = breath(t + 0.8);
	place(c, x, y + 4 * b, size, 0.009 * b);
	const draw = () => c.drawImage(sheet, happy ? 891 : 0, 0, 882, 887, 0, 0, 509, 512);
	// The neckline is below the chin in both poses. The moving head carries
	// the entire jaw and the earring, including the loose hair behind them.
	const blouse = happy
		? 'M0 299L171 285L218 270Q241 319 275 349L296 366L329 327L337 269L512 290V512H0Z'
		: 'M0 296L201 282L241 299L280 368H302L329 321L339 256L512 288V512H0Z';
	piece(c, happy ? 'M196 239L307 230L351 229V375H235L210 278Z' : 'M226 267L303 230L351 228V375H222Z', draw);
	c.save();
	pivot(c, 282, 293, 0.045 * sin(t * 1.79) + 0.018 * cos(t * 3.4) + (happy ? 0.06 : -0.074) * Math.exp(-1.7 * t));
	piece(c, 'M310 65Q386 149 337 228L416 281H512V0H310Z', draw, 354, 136, 0.046 * sin(t * 2.35) + 0.029 * sin(t * 4.03));
	piece(
		c,
		happy
			? 'M0 0H327Q401 141 361 233L385 265L325 270L321 332L249 335L215 268L191 284L155 296H0Z'
			: 'M0 0H327Q401 141 361 233L382 253L337 256L326 322L256 348L219 296L191 281L120 294H0Z',
		draw,
	);
	const close = blink(t + 0.77);
	if (happy) {
		lid(c, draw, [202, 130, 205, 107, 124, 220, 106, 119, 241, 117], close, '#d58a58');
		lid(c, draw, [172, 142, 166, 134, 145, 156, 132, 150, 150, 150], close, '#ac5e40');
	} else {
		lid(c, draw, [202, 181, 200, 166, 183, 223, 169, 180, 240, 163], close, '#9e5143');
		lid(c, draw, [176, 190, 170, 184, 195, 159, 184, 202, 154, 194], close, '#744352');
	}
	curl(c, 299, 68, 0.57, 147, t + 3, 4, '#ed813b');
	curl(c, 121, 104, 1.83, 109, t + 1, 4, happy ? '#ffcd68' : '#774b52');
	c.restore();
	piece(c, blouse, draw);
	c.restore();
}

// Finger roots overlap the palm. The two touching fingers share one
// silhouette, so their outlines stay joined as the hand opens.
const palm = 'M146 239L200 238L267 171L339 181L351 226L376 256L373 318L217 374L185 383L146 299Z';
const digits: [string, number, number, number][] = [
	['M158 263L239 245L266 167L317 77L239 37Z', 196, 227, 0.121],
	['M307 177L322 237L361 230L415 204L479 147L447 108Z', 339, 212, -0.136],
	['M333 241L363 228L415 204L468 167L511 186V219L472 230L431 250L412 259L400 260L344 267Z', 360, 249, -0.103],
	['M341 267L400 260L412 259L431 250L472 230L511 219V349H331Z', 365, 291, -0.051],
];
const anchors = {open: [355, 246], point: [486, 155], carry: [340, 192]};
type Gesture = keyof typeof anchors;
const frames = {open: 1, point: 3, carry: 5};

export function hand(
	c: Pen,
	sheet: HTMLImageElement,
	gesture: Gesture,
	t: number,
	x: number,
	y: number,
	size: number,
	angle = 0,
	flip = false,
	grip = 0,
) {
	const [px, py] = anchors[gesture];
	const draw = drawing(c, sheet, frames[gesture]);
	const wrist = (gesture === 'carry' ? 0.025 : 0.057) * sin(2.42 * t) + 0.019 * sin(t * 4.1);
	c.save();
	c.translate(x, y);
	c.rotate(angle);
	c.scale(((flip ? -1 : 1) * size) / 512, size / 512);
	c.translate(-px, -py);
	// The fingertips stay pinned to the prop while the forearm follows.
	if (gesture === 'open') {
		piece(c, 'M0 218L175 251L250 382V508H0Z', draw, 180, 313, wrist);
		for (const [cut, fx, fy, limit] of digits) {
			piece(c, cut, draw, fx, fy, limit * (grip + 0.255 * sin(2.7 * t + fy * 0.04)));
		}
		piece(c, palm, draw);
	} else {
		pivot(c, px, py, wrist * (1 - grip));
		draw();
	}
	c.restore();
}

// A close-up of the keyboard. The curled fingertips land a fraction of a beat apart.
export function typing(c: Pen, sheet: HTMLImageElement, clock: number, t: number, x: number, y: number, size: number) {
	const draw = drawing(c, sheet, 0);
	const index = 'M239 182L305 211L341 176L359 162L378 156L464 158V85H316Z';
	const middle = 'M312 196L341 176L359 162L378 156L477 177V232L435 231L420 218L381 210L343 222L310 225Z';
	const speed = (0.38 + 0.62 * Math.exp(-t)) * (0.62 + 0.38 * cos(clock * 2.7));
	c.save();
	c.translate(x + 12 * sin(clock * 1.82), y + 5 * sin(clock * 2.8));
	c.scale(size / 512, size / 512);
	c.rotate(0.92 + 0.045 * sin(clock * 3));
	c.translate(-428, -132);
	piece(c, 'M0 137L294 168L323 189L350 222L391 216L421 219L478 284V508H0Z', draw);
	piece(c, index, draw, 292, 175, 0.115 * sin(clock * 13) * speed);
	piece(c, middle, draw, 343, 195, 0.105 * sin(clock * 13 - 1.6) * speed);
	piece(c, 'M220 246L258 190L313 175L341 233L380 225L434 218L432 256L288 292Z', draw);
	c.restore();
}
