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

const cell = 'M0 0H512V508H0Z';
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
	return Math.max(0, 1 - Math.abs(u - 2.84) / 0.105, 1 - Math.abs(u - 6.57) / 0.122, 0.85 - Math.abs(u - 6.88) / 0.092);
}
function lid(c: Pen, x: number, y: number, w: number, angle: number, amount: number, tone: string) {
	if (amount <= 0) return;
	c.save();
	c.translate(x, y);
	c.rotate(angle);
	c.scale(w / 2, w / 2);
	const d = amount * 1.52 - 1.08;
	const shade = c.createLinearGradient(0, -0.8, 0, 0.39);
	shade.addColorStop(0, '#301018');
	shade.addColorStop(0.7, tone);
	shade.addColorStop(1, tone);
	c.fillStyle = shade;
	c.beginPath();
	c.moveTo(-1, -0.03);
	c.quadraticCurveTo(0, -1.34, 1, -0.16);
	c.quadraticCurveTo(0, d, -1, -0.03);
	c.globalAlpha = Math.min(1, amount * 5);
	c.fill();
	c.beginPath();
	c.moveTo(-0.93, -0.03);
	c.quadraticCurveTo(0.12, d, 1, -0.13);
	c.lineWidth = 0.165;
	c.strokeStyle = '#26121b';
	c.stroke();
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
		c.lineWidth = i === 0 ? 1.4 : i === 1 ? 2.3 : 0.85;
		c.stroke();
	}
	c.restore();
}

const collar = 'M0 185L120 180 Q199 187 268 245 L282 276 L512 282 V512H0Z';
const fringe = 'M343 47 Q390 81 382 123L403 205H512V0H394Z';
export function lead(c: Pen, sheet: HTMLImageElement, t: number, x: number, y: number, size: number, nod: number, smile = false) {
	const b = breath(t);
	place(c, x, y + b * 3, size, b * 0.009);
	const draw = drawing(c, sheet, smile ? 5 : 2);
	const tip = nod + 0.032 * sin(1.48 * t) + 0.014 * cos(3.21 * t);
	// The dark fold of the standing collar sits behind the jaw.
	piece(c, 'M162 148L232 126 283 222 273 274 163 219Z', draw);
	c.save();
	pivot(c, 231, 184, tip);
	const tail = smile ? 'M379 39Q415 96 400 155L428 224H512V0H410Z' : fringe;
	piece(
		c,
		smile ? 'M348 35Q388 107 392 155L413 203H512V0H390Z' : 'M321 38Q365 97 374 123L392 188H512V0H376Z',
		draw,
		355,
		69,
		0.078 * sin(2.84 * t - 0.8) + 0.052 * sin(4.5 * t) - tip * 0.19,
	);
	piece(c, cell + 'M0 151L116 159 137 179Q203 183 261 238L282 276H512V512H0Z' + tail, draw);
	if (!smile) lid(c, 347, 138, 28, 0.21, blink(t), '#b77650');
	curl(c, 311, 40, 0.34, 124, t, -tip * 41, '#da8847');
	curl(c, 328, smile ? 92 : 68, 1.57, 89, t + 0.72, -tip * 32, '#bc6d42');
	curl(c, 210, 47, 2.96, 103, t + 1.6, tip * 36, '#915133');
	c.restore();
	piece(c, collar, draw);
	c.restore();
}

// Both versions of Lena have the same camera and different lighting, separated
// in the story by a full day. Her curls and eyelids move within each shot.
export function client(c: Pen, sheet: HTMLImageElement, t: number, x: number, y: number, size: number, happy: boolean) {
	const b = breath(t + 0.8);
	place(c, x, y + 4 * b, size, 0.009 * b);
	const draw = () => c.drawImage(sheet, happy ? 891 : 0, 0, 882, 887, 0, 0, 509, 512);
	const body = happy ? 'M0 294L205 279 267 249 327 264 512 294V512H0Z' : 'M0 306L202 289 312 226 339 255 512 293V512H0Z';
	const waves = 'M327 113Q370 187 338 241L453 272H512V0H371Z';
	piece(c, body, draw);
	piece(c, 'M211 223L296 198 317 259 273 289 244 275Z', draw);
	c.save();
	pivot(c, 280, 239, 0.049 * sin(t * 1.79) + 0.021 * cos(t * 3.4) + (happy ? 0.06 : -0.074) * Math.exp(-1.7 * t));
	piece(c, waves, draw, 341, 132, 0.065 * sin(t * 2.35) + 0.052 * sin(t * 4.03));
	piece(c, cell + body + 'M343 104Q391 187 350 241L453 272H512V0H396Z', draw);
	const close = blink(t + 0.77);
	lid(c, happy ? 216 : 217, happy ? 120 : 174, 37, -0.21, close, happy ? '#d48855' : '#a85846');
	lid(c, happy ? 162 : 163, happy ? 142 : 192, 24, -0.19, close, happy ? '#bc6c43' : '#744352');
	curl(c, 299, 68, 0.57, 160, t + 3, 4, '#ed813b');
	curl(c, 120, 110, 1.99, 152, t + 1, 4, happy ? '#ffcd68' : '#774b52');
	c.restore();
	c.restore();
}

// The wrist turns relative to the cuff. On the open palm all five digits
// have their own hinge, so the fingers can curl independently as the hand gestures.
const palm = 'M160 234L206 178Q223 208 310 170L331 197Q365 248 379 289L356 335L205 380 152 351 122 285Z';
const digits: [string, number, number, number][] = [
	['M144 209L221 241 282 191 358 67 156 14Z', 233, 199, 0.175],
	['M299 198L332 230 496 162 481 88 330 117Z', 342, 211, -0.157],
	['M324 237L339 265 405 263 512 215V161L428 199 361 235Z', 360, 249, -0.117],
	['M340 258L357 291 444 266 461 277 511 262V218L416 261Z', 371, 271, -0.074],
	['M342 279L341 329 467 319 455 272 444 265 405 278Z', 365, 292, -0.043],
];
const fingertip = 'M337 117L351 183 502 196 512 88Z';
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
		piece(c, 'M0 199L147 216Q210 277 245 408V508H0Z', draw, 180, 313, wrist);
		for (const [cut, fx, fy, limit] of digits) {
			piece(c, cut, draw, fx, fy, limit * (grip + 0.255 * sin(2.7 * t + fy * 0.04)));
		}
		piece(c, palm, draw);
	} else if (gesture === 'point') {
		const bend = wrist * (1 - grip);
		piece(c, cell + fingertip, draw, 349, 165, bend);
		piece(c, 'M329 117L341 179 502 196 512 88Z', draw);
	} else {
		pivot(c, px, py, wrist);
		draw();
	}
	c.restore();
}

// A close-up of the keyboard. The curled fingertips land a fraction of a beat apart.
export function typing(c: Pen, sheet: HTMLImageElement, clock: number, t: number, x: number, y: number, size: number) {
	const draw = drawing(c, sheet, 0);
	const index = 'M236 184L314 118 474 82 465 157 343 160 296 202Z';
	const middle = 'M329 186L385 162 457 182 482 238 428 223 392 205 347 226Z';
	const speed = (0.38 + 0.62 * Math.exp(-t)) * (0.62 + 0.38 * cos(clock * 2.7));
	c.save();
	c.translate(x + 12 * sin(clock * 1.82), y + 5 * sin(clock * 2.8));
	c.scale(size / 512, size / 512);
	c.rotate(0.92 + 0.045 * sin(clock * 3));
	c.translate(-428, -132);
	piece(c, cell + index + middle, draw);
	piece(c, index, draw, 292, 175, 0.115 * sin(clock * 13) * speed);
	piece(c, middle, draw, 343, 195, 0.105 * sin(clock * 13 - 1.6) * speed);
	piece(c, 'M228 183L287 161 331 159 343 221 274 249Z', draw);
	c.restore();
}
