import {smooth} from './particleMorph';

// Belt positions in the three 1732 × 908 paintings.
export const pins = [[945, 517], [966, 563], [943, 605]];
const linings = ['#89210b', '#1d6483', '#852880'];
const glints = ['#e1b5b3', '#91e8ff', '#e7acff'];

// A little of the sky just upwind is visible as the hem lifts. Keep the
// original shoulders, arms and legs outside the moving fabric.
const skyColors = [['#ff8107', '#ffb01c'], ['#28b7e4', '#b9ffff'], ['#f473fe', '#ffd6ff']];
function skyBehind(image: HTMLImageElement, scene: number) {
	const [x, y] = pins[scene];
	const patch = document.createElement('canvas');
	patch.width = 108;
	patch.height = 88;
	const ctx = patch.getContext('2d')!;
	ctx.translate(125, 0);
	// Draw just the soft shadow as a feathered mask.
	ctx.save();
	ctx.translate(-150, 0);
	ctx.shadowOffsetX = 150;
	ctx.shadowBlur = 9;
	ctx.shadowColor = '#000';
	const hem = new Path2D('M-109 45 L-75 31 Q-39 33 -17 12 L-12 81 L-74 80 L-96 67 Z');
	for (let i = 0; i < 5; i++) ctx.fill(hem);
	ctx.restore();
	ctx.globalCompositeOperation = 'source-in';
	const sky = ctx.createLinearGradient(-84, 23, -52, 83);
	sky.addColorStop(0, skyColors[scene][0]);
	sky.addColorStop(1, skyColors[scene][1]);
	ctx.fillStyle = sky;
	ctx.fillRect(-125, 0, patch.width, patch.height);
	ctx.globalCompositeOperation = 'source-atop';
	ctx.globalAlpha = .21;
	ctx.drawImage(image, x - 226, y + 8, 108, 88, -125, 0, 108, 88);
	return patch;
}

const lengths = [
	107, 118, 122, 114, 127, 135, 155, 134, 132, 130, 123, 123, 108,
	116, 113, 112, 129, 111, 106, 102, 108, 93, 94, 103, 85, 88, 83, 65,
];

export function makeCloak(image: HTMLImageElement, scene: number) {
	const patch = skyBehind(image, scene);
	return (ctx: CanvasRenderingContext2D, time: number, useSky: boolean, light: number) => drawCloak(ctx, useSky ? patch : null, scene, time, light);
}

function drawCloak(ctx: CanvasRenderingContext2D, patch: HTMLCanvasElement | null, scene: number, time: number, bounce: number) {
	const [x, y] = pins[scene];
	ctx.save();
	ctx.translate(x, y);
	if (patch) ctx.drawImage(patch, -125, 0);

	// Integrate bending angles down each seam. Segment lengths stay fixed
	// as gravity gives way to a travelling gust and a faster ripple at the tip.
	const gust = .5 + .5 * Math.sin(time * 1.73 + Math.sin(.89 * time));
	const phase = time * 4.1 + .68 * Math.sin(time * 2.2);
	const seams = lengths.map((length, i) => {
		const v = i / (lengths.length - 1);
		let px = 6 * v, py = 14 * v;
		const points = [{x: px, y: py}];
		for (let s = 0; s < length; s += 4) {
			const drape = (1.1 + .49 * v) * Math.exp(-((s / (33 + 26 * v)) ** 2));
			const wind = smooth((s - 9) / 59);
			const wave = Math.sin(phase - s * .062 - v * 1.25);
			const ripple = Math.sin(time * 8.3 - s * .14 - 2.8 * v);
			const angle = drape + wind * ((.45 + gust * .27) * wave + .27 * ripple - .18 * gust) * (1 - .64 * v);
			const step = Math.min(4, length - s);
			px -= step * Math.cos(angle);
			py += step * Math.sin(angle);
			points.push({x: px, y: py});
		}
		return points;
	});

	// Overlap the folds, working from the lining up to the lit ridges.
	for (let i = seams.length - 2; i >= 0; i--) {
		const edge = seams[i];
		const v = i / seams.length;
		const path = new Path2D();
		for (const point of edge) path.lineTo(point.x, point.y);
		const tip = edge[edge.length - 1];
		const next = seams[i + 1].at(-1)!;
		path.lineTo((tip.x + next.x) / 2 + 3 * Math.sin(i * 7), (tip.y + next.y) / 2 + 1.4 * Math.cos(i * 5 + phase));
		for (let j = seams[i + 1].length - 1; j >= 0; j--) {
			const point = seams[i + 1][j];
			path.lineTo(point.x, point.y);
		}
		path.closePath();
		const velvet = ctx.createLinearGradient(0, 21, -25, 87);
		velvet.addColorStop(0, '#06070c');
		velvet.addColorStop(.36, '#080710');
		velvet.addColorStop(1, v > .55 ? linings[scene] : '#311c28');
		ctx.fillStyle = ctx.strokeStyle = velvet;
		ctx.lineWidth = .73;
		ctx.fill(path);
		ctx.stroke(path);
		const light = Math.cos(i * 1.03 + Math.sin(i * 3.9) + .55 * Math.sin(phase - v * 3));
		const highlight = ctx.createLinearGradient(0, 0, -102, 55);
		highlight.addColorStop(0, 'transparent');
		highlight.addColorStop(.55 + .31 * Math.sin(phase - v * 8), glints[scene]);
		highlight.addColorStop(1, 'transparent');
		ctx.globalAlpha = light < 0 ? -light * .85 : light ** 4 * (v < .58 ? .37 : .09) * bounce;
		ctx.fillStyle = light < 0 ? '#000' : highlight;
		ctx.fill(path);
		ctx.globalAlpha = 1;
	}
	ctx.restore();
}
