import type {Step} from '../../data/workflow';
import {client, hand, lead, typing} from './actors';
import {agent, connect, ease, guide, order, printReceipt, reconciliation, records, rollout} from './props';

export type Art = {en: boolean} & Record<'office' | 'client' | 'plates' | 'igor' | 'hands' | 'cafe', HTMLImageElement>;
export type Shot = {step: Step; time: number; clock: number; checks: {index: number; time: number}[]; aim: number};
type Pen = CanvasRenderingContext2D;
const {sin, cos} = Math;

function backdrop(c: Pen, image: HTMLImageElement, index: number, w: number, h: number) {
	const sw = Math.min(824, (458 * w) / h);
	const sh = Math.min(458, (824 * h) / w);
	c.drawImage(image, 418 + (index % 2) * 836 - sw / 2, 235 + Math.floor(index / 2) * 470 - sh / 2, sw, sh, 0, 0, w, h);
}

// Panels share the page, with a solid ink gutter between adjacent viewpoints.
function panel(c: Pen, cut: string, draw: () => void) {
	const path = new Path2D(cut);
	c.save();
	c.clip(path);
	draw();
	c.restore();
	c.save();
	c.strokeStyle = '#160c13';
	c.lineWidth = 17;
	c.stroke(path);
	c.strokeStyle = '#ffedcd';
	c.lineWidth = 5;
	c.stroke(path);
	c.restore();
}

// The printer slot and the monitor glass have fixed positions on their drawings.
// Keep their contents in the same local coordinates at every viewport size.
function plate(c: Pen, art: Art, index: number, x: number, y: number, width: number, content?: () => void) {
	c.save();
	c.translate(x, y);
	c.scale(width / 768, width / 768);
	c.drawImage(art.cafe, (index % 2) * 768 + 4, Math.floor(index / 2) * 512 + 4, 760, 504, 4, 4, 760, 504);
	content?.();
	c.restore();
}

const violet = '#d79aff';

function cafe(c: Pen, art: Art, shot: Shot, w: number) {
	const {step, clock, time} = shot;
	const happy = step === 'delivered';
	const close = step === 'reply';
	const offset = happy ? w * 0.32 : 0;
	if (happy) plate(c, art, 3, -60, -5, 638);
	panel(c, `M${offset + (happy ? 79 : -20)} -15H${w + 20}V416H${offset - 12}Z`, () => {
		c.drawImage(art.office, 0, happy ? 630 : 1, 1240, 615, offset - 16, -4, 840, 417);
		client(c, art.client, clock, w - (close || (happy && w < 580) ? 60 : 114), close ? 590 : 446, close ? 660 : 430, happy);
	});
	if (happy) {
		const lift = ease((time - .5) / .55);
		hand(c, art.hands, 'carry', clock, w * .27, 375 + 165 * (1 - lift), w < 580 ? 211 : 301, -.12);
	}
}

function leadIn(c: Pen, art: Art, shot: Shot, w: number) {
	const {step, clock, time: t, aim} = shot;
	const question = step === 'clarify';
	const merge = step === 'merge';
	const wide = w > 760;
	backdrop(c, art.plates, merge ? 3 : 0, w, 400);
	const nod = 0.06 + 0.06 * aim + 0.061 * sin(clock * 1.52) + 0.096 * sin(6 * t) * Math.exp(-1.9 * t);
	lead(c, art.igor, clock, question ? 43 : 58, merge ? 523 : 455, merge ? 557 : 465, nod);
	if (question) {
		const gesture = sin(clock * 2.7);
		hand(
			c,
			art.hands,
			'open',
			clock,
			w * 0.56 + 6 * gesture,
			297 + 15 * gesture + 70 * (1 - ease(t * 2)),
			288,
			-0.02 + 0.1 * gesture,
			false,
			0.28 + 0.24 * cos(clock * 1.72),
		);
		return;
	}
	if (merge) {
		const x = w * 0.73;
		const join = ease((t - 0.05) / 0.9);
		for (const [i, tint] of ['#68eaff', '#ffc561', '#76ffbc'].entries()) {
			agent(c, x + (i - 1) * (205 - 117 * join), 332 - 45 * join + 15 * Math.abs(i - 1), 77, tint, clock + i, 0);
		}
		hand(c, art.hands, 'open', clock, x - 42, 404 - 39 * join, 346, -0.19, false, 0.33);
		return;
	}

	if (wide) {
		for (const [i, tint] of ['#68eaff', '#ffc561', '#76ffbc'].entries()) {
			const spread = ease((t - i * 0.14) / 0.86);
			agent(c, w - 208 + i * 52, 388 - (295 - i * 64) * spread, 108, tint, clock + i, aim);
		}
	}
	panel(c, `M-12 374L${w + 16} ${wide ? 235 : 256}V418H-14Z`, () => {
		plate(c, art, 2, -13, 309 - w * 0.28, w + 26);
		typing(c, art.hands, clock, t, w * 0.65, 333, 422);
	});
}

function correction(c: Pen, art: Art, shot: Shot, w: number) {
	const {clock, time: t, aim} = shot;
	const wide = w > 760;
	const width = wide ? 524 : 428;
	const x = w - width - (wide ? 26 : -5);
	backdrop(c, art.plates, 2, w, 400);
	plate(c, art, 1, x, wide ? 68 : 126, width, () => {
		c.translate(142, 113);
		c.font = '850 58px Onest,sans-serif';
		for (const [i, id] of ['03', '08'].entries()) {
			const y = i * 120;
			c.fillStyle = '#ffae52';
			c.fillText((art.en ? 'Café ' : 'Точка ') + id, 0, y + 34);
			c.fillStyle = '#fff9dc';
			c.fillText(art.en ? '#42' : '№ 42', 303, y + 34);
			if (t > 0.68 + i * 0.42) {
				c.fillStyle = '#79ffd5';
				c.fillText('✓', 474, y + 34);
			}
		}
	});
	panel(c, `M-12 -12H${x + 112}L${x - 39} 414H-12Z`, () => {
		plate(c, art, 2, -180, -8, 674);
		typing(c, art.hands, clock, t, x * 0.49, 346, 520);
	});
	agent(c, x - 68, 242, 123, '#68eaff', clock, aim);
	agent(c, x + (wide ? 47 : 4), 328, 113, '#76ffbc', clock + 1, aim);
}

function investigation(c: Pen, art: Art, shot: Shot, w: number) {
	const {clock, time: t} = shot;
	backdrop(c, art.plates, 1, w, 400);
	plate(c, art, 0, w * 0.223 - 340, 80, 678, () => printReceipt(c, art.en, t, clock));
	panel(c, `M${w * 0.53} -16H${w + 10}V410H${w * 0.4}Z`, () => {
		backdrop(c, art.plates, 2, w, 400);
		c.translate(w * 0.725, 247 + 132 * (1 - ease(t * 1.9)));
		c.rotate(0.13);
		c.scale(0.84, 0.84);
		order(c, art.en, 42, 'missing', clock);
	});
	const tap = ease((t - 0.32) * 2.4) - 0.68 * ease((t - 1) * 2.45);
	hand(
		c,
		art.hands,
		'point',
		clock,
		w * 0.717 - 70 * (1 - tap) + sin(clock * 2.6) * 8,
		295 + 74 * (1 - tap) + 202 * (1 - ease(t * 2.15)) + cos(clock * 2.36) * 6,
		425,
		-0.14,
		false,
		tap,
	);
}

function parallel(c: Pen, art: Art, shot: Shot, w: number) {
	const {step, clock, time: t, aim} = shot;
	const plug = step === 'connector';
	const tests = step === 'tests';
	const color = plug ? '#68eaff' : tests ? '#76ffbc' : '#ffc561';
	backdrop(c, art.plates, plug ? 0 : tests ? 1 : 3, w, 400);
	c.fillStyle = '#0a081754';
	c.fillRect(0, 0, w, 400);
	c.save();
	c.translate(w * 0.715, 148 + 5 * sin(clock * 2.33));
	c.rotate(-0.08);
	if (plug) connect(c, t, color);
	else records(c, art.en, t, tests);
	c.restore();
	agent(c, w * 0.271 - 130 * (1 - ease(t * 2.65)), 150, 204, color, clock, aim);
}

function review(c: Pen, art: Art, shot: Shot, w: number) {
	const {clock, time: t, aim} = shot;
	backdrop(c, art.plates, 0, w, 400);
	panel(c, `M${w * 0.55} -15H${w + 13}V415H${w * 0.46}Z`, () => backdrop(c, art.plates, 2, w, 400));
	const s = Math.min(0.83, w / 925);
	for (let i = 0; i < 2; i++) {
		const x = w * (i ? 0.777 : 0.264);
		const y = 242 + 5 * sin(clock * 2.2 + i * 3) + 116 * (1 - ease((t - i * 0.26) * 2.4));
		c.save();
		c.translate(x, y);
		c.rotate((i ? 0.14 : -0.086) + 0.017 * sin(clock * 2.1));
		c.scale(s, s);
		order(c, art.en, 42, i ? 'missing' : 'ready', clock);
		c.restore();
		hand(c, art.hands, 'carry', clock + i, x - (i ? -48 : 48) * s, y + 129 * s, 353 * s, i ? 0.15 : -0.17, Boolean(i));
	}
	agent(c, w * 0.51, 288 + 241 * (1 - ease((t - 0.54) * 2.8)), w * 0.174, violet, clock, aim);
}

function recheck(c: Pen, art: Art, shot: Shot, w: number) {
	const {clock, time: t, aim} = shot;
	backdrop(c, art.plates, 0, w, 400);
	plate(c, art, 1, w * 0.12, 94, w * 0.94, () => reconciliation(c, art.en, t));
	agent(c, w * 0.154, 302, 130, violet, clock, aim);
}

function acceptance(c: Pen, art: Art, shot: Shot, w: number) {
	const {clock, checks, time: t} = shot;
	const wide = w > 760;
	const x = w * (wide ? 0.737 : 0.69),
		y = wide ? 248 : 276;
	const wave = sin(clock * 2.24);
	const tap = checks.reduce((power, {time}) => {
		const age = t - time;
		return Math.max(power, ease(age * 4.5) - ease((age - 0.41) * 2.8));
	}, 0);
	const dt = t - (checks.at(-1)?.time ?? Infinity);
	backdrop(c, art.plates, 3, w, 400);
	lead(c, art.igor, clock, wide ? 75 : 33, 459, 479, 0.098 + 0.096 * tap + 0.034 * wave, true);
	c.save();
	c.translate(x, y + 6 * wave + 135 * (1 - ease(t * 2.7)));
	c.rotate(-0.09 + 0.059 * tap + 0.019 * wave);
	const s = wide ? 0.92 : 0.74;
	c.scale(s, s);
	const selected = checks.at(dt > 0.19 ? -1 : -2)?.index;
	order(c, art.en, selected ? 79 : 42, selected === undefined ? 'pending' : 'ready', clock);
	c.restore();
	const px = x + 12 - (1 - tap) * (wide ? 205 : 145) + 9 * cos(clock * 2.65);
	const py = y + 45 + (1 - tap) * 48 + 7 * wave;
	hand(c, art.hands, 'point', clock, px, py, wide ? 508 : 391, 0.07 + 0.044 * wave, false, tap);
}

function finish(c: Pen, art: Art, shot: Shot, w: number) {
	const {time: t, clock} = shot;
	backdrop(c, art.plates, 1, w, 400);
	const wave = sin(clock * 2.52);
	c.save();
	c.translate(w * 0.284, 260 + wave * 4);
	c.rotate(-0.04);
	c.scale(0.76, 0.76);
	order(c, art.en, 42, 'download', clock);
	c.restore();
	hand(c, art.hands, 'point', clock, w * 0.259, 331 + wave * 5, 283, -0.09);
	c.save();
	c.translate(w * 0.74, 244 + wave * 6);
	c.scale(0.89, 0.89);
	guide(c, art.en, t);
	c.restore();
	const turn = ease((t - 0.12) / 1.14);
	hand(c, art.hands, 'point', clock, w * 0.81 - 126 * turn, 335 - 51 * sin(turn * Math.PI) + wave * 4, 303, 0.01, true, turn);
}

// Keep a fixed height in drawing units. The page grid sets the width of each shot.
export function paint(c: Pen, art: Art, current: Shot, still: boolean) {
	const scale = c.canvas.height / 400;
	const w = c.canvas.width / scale;
	const shot = still
		? {...current, clock: 3.2, time: 3.2, aim: 0, checks: current.checks.map(({index}) => ({index, time: 0}))}
		: current;
	c.setTransform(scale, 0, 0, scale, 0, 0);
	c.fillStyle = '#140d19';
	c.fillRect(0, 0, w, 400);
	switch (shot.step) {
		case 'request':
		case 'reply':
		case 'delivered':
			cafe(c, art, shot, w);
			break;
		case 'clarify':
		case 'build':
		case 'merge':
			leadIn(c, art, shot, w);
			break;
		case 'fix':
			correction(c, art, shot, w);
			break;
		case 'assign':
			investigation(c, art, shot, w);
			break;
		case 'connector':
		case 'archive':
		case 'tests':
			parallel(c, art, shot, w);
			break;
		case 'review':
			review(c, art, shot, w);
			break;
		case 'recheck':
			recheck(c, art, shot, w);
			break;
		case 'accept':
			acceptance(c, art, shot, w);
			break;
		case 'finish':
			finish(c, art, shot, w);
			break;
		case 'pilot':
			backdrop(c, art.plates, 3, w, 400);
			rollout(c, w, shot.time);
			break;
	}
}
