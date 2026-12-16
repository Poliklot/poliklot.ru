import type {Plan} from '../data/stackPlans';

// The larger foreground marks set the composition. Everything else occupies
// the widest available spaces, including after a change of aspect ratio.
const foreground: Record<string, [number, number, number]> = {
	React: [.155, .39, .87], Docker: [.73, .18, .89], Figma: [.85, .58, .77],
	Flutter: [.29, .8, .71], PostgreSQL: [.59, .82, .72], TypeScript: [.34, .18, .61],
	Redis: [.08, .73, .65], Kubernetes: [.68, .69, .65], 'OpenAI API': [.88, .27, .73],
	'GitLab CI': [.45, .78, .65], Astro: [.54, .12, .59], 'Node.js': [.92, .8, .59],
	Codex: [.17, .14, .67], Vue: [.24, .6, .59], 'GitHub Actions': [.77, .39, .57],
};

export type Space = {width: number; height: number; titleWidth: number; titleHeight: number};
export type Spot = {x: number; y: number; size: number};
export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(n, hi));

export function distribute(names: string[], {width: w, height: h, titleWidth, titleHeight}: Space) {
	const compact = w < 640;
	const unit = Math.min(125, Math.sqrt((w * h - titleWidth * titleHeight) / names.length));
	const result: Spot[] = [];
	const order = names.map((name, i) => {
		const anchor = foreground[name];
		const depth = anchor?.[2] ?? .26 + .24 * (i * .618034 % 1);
		return {i, anchor, size: Math.max(compact ? 17 : 19, unit * depth)};
	}).sort((a, b) => b.size - a.size);
	// Deterministic low-discrepancy samples, so a resize never reshuffles at random.
	const candidates = Array.from({length: 900}, (_, i) => ({
		x: w * ((i + 1) * .754877666 % 1), y: h * ((i + 1) * .569840296 % 1), gap: Infinity,
	}));
	for (const point of candidates) {
		point.gap = Math.min(point.x, w - point.x, point.y, h - point.y,
			Math.max(Math.abs(point.x - w / 2) - titleWidth / 2, Math.abs(point.y - h / 2) - titleHeight / 2));
	}
	for (const {i, anchor, size} of order) {
		let score = -Infinity;
		let best = candidates[0];
		for (const point of candidates) {
			let value = point.gap;
			if (anchor) {
				const dx = point.x - w * anchor[0];
				const dy = point.y - h * anchor[1];
				value = Math.min(value, size * .82) - Math.sqrt(dx * dx + dy * dy) * .42;
			}
			if (value > score) { best = point; score = value; }
		}
		const {x, y} = best;
		result[i] = {x, y, size};
		for (const p of candidates) {
			const dx = p.x - x, dy = p.y - y;
			p.gap = Math.min(p.gap, Math.sqrt(dx * dx + dy * dy) - size * .55);
		}
	}
	return result;
}

// Sample by arc length, so filtered tools have room even on a tall phone.
export function halo(count: number, {width, height, titleWidth, titleHeight}: Space): Spot[] {
	if (!count) return [];
	const rx = width * (width <= 672 ? .43 : .37), ry = height * .35;
	// On phones the project buttons span almost the whole field. Split the
	// ellipse into two arcs so they never sit over a tool's tap target.
	if (width <= 672) {
		const size = Math.min(46, width * .105);
		const limit = Math.acos(Math.min(.8, (titleHeight / 2 + size / 2 + 20) / ry));
		const arc = (n: number, direction: number) => Array.from({length: n}, (_, i) => {
			const angle = n === 1 ? 0 : (2 * i / (n - 1) - 1) * limit;
			return {x: width/2 + direction * rx * Math.sin(angle), y: height/2 - direction * ry * Math.cos(angle), size};
		});
		return [...arc(Math.ceil(count / 2), 1), ...arc(Math.floor(count / 2), -1)];
	}
	const points = [{x: width / 2, y: height / 2 - ry, length: 0}];
	for (let i = 1; i <= 160; i++) {
		const angle = i * Math.PI / 80;
		const x = width / 2 + rx * Math.sin(angle), y = height / 2 - ry * Math.cos(angle);
		const last = points[i - 1];
		points.push({x, y, length: last.length + Math.hypot(x - last.x, y - last.y)});
	}
	const gap = points.at(-1)!.length / count;
	const size = Math.min(gap * .48, width * .105, height * .13, 88);
	// Desktop marks have a caption below them. Centre the pair and leave
	// room for its drift around the title and the project buttons.
	const caption = 36;
	const clearance = (titleHeight + size) / 2 + 8;
	return Array.from({length: count}, (_, i) => {
		const point = points.find(p => p.length >= i * gap)!;
		const x = point.x;
		let y = point.y - caption / 2;
		if (Math.abs(x - width / 2) < titleWidth / 2 + size) {
			y = y < height / 2 ? Math.min(y, height / 2 - clearance - caption) : Math.max(y, height / 2 + clearance);
		}
		return {x, y, size};
	});
}

// Leave the middle of the stage open for the scene. The two sides become
// rows above and below it on narrow displays.
export function planLayout(plan: Plan, ids: string[], vertical: boolean, width: number, height: number) {
	const centers = new Map<string, {x: number; y: number}>();
	for (const side of ['left', 'right']) {
		const bank = ids.filter(id => plan.stages[id].side === side)
			.sort((a, b) => plan.stages[a].order - plan.stages[b].order);
		const columns = vertical ? Math.min(3, bank.length === 4 ? 2 : bank.length) : Math.ceil(bank.length / 3);
		const rows = Math.ceil(bank.length / columns);
		bank.forEach((id, i) => {
			const row = Math.floor(i / columns);
			const across = Math.min(columns, bank.length - row * columns);
			const col = i % columns - (across - 1) / 2;
			let u, v;
			if (vertical) {
				u = .5 + col / across;
				const step = rows < 3 ? .16 : Math.max(.102, 62 / height);
				v = side === 'left' ? (rows === 1 ? .115 : .055 + row * step) :
					(rows === 1 ? .805 : .92 - (rows - row - 1) * step);
			} else {
				u = (side === 'left' ? .14 : .86) + col * (columns === 3 ? .097 : .15);
				v = .46 + (row - (rows - 1) / 2) * (rows === 2 ? .46 : .325);
			}
			centers.set(id, {x: u * width, y: v * height});
		});
	}
	return centers;
}
