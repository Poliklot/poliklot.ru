// Extra width, vertical stretch, lean and rise. The top bar of Г opens
// outwards, bowls round out, and Й stays low to protect the breve.
const shapes: Record<string, [number, number, number, number]> = {
	И: [1.01, .04, -5, 0],
	Г: [1.42, .035, -2, -3],
	О: [1.37, -.09, 0, 0],
	Р: [1.08, .065, 3, -2],
	Ь: [1.16, -.03, -3, 3],
	М: [.84, .04, 0, -1.5],
	А: [1.06, .09, 0, 1],
	Й: [.98, -.04, 4, .5],
	В: [1.19, .02, -3, 2],
	I: [1.72, .08, -6, 0],
	G: [1.21, -.04, 0, 1.5],
	R: [1.07, .05, 2, -2],
	Y: [1.17, .08, 0, -3],
	V: [1.11, .04, 3, -2],
};
const latin: Record<string, string> = {M: 'М', A: 'А', O: 'О'};

function shape(char: string, line: number, index: number) {
	const key = latin[char] ?? char;
	// Give the repeated bowls three signatures: flat oval, rising arch, lean.
	if (line && key === 'О') return index === 3 ? [.83, .14, -2, -2] : [1.21, .03, -6, 1];
	if (line && (key === 'Р' || key === 'R')) return [1.26, -.05, -4, -1.5];
	return shapes[key] ?? shapes.О;
}

export function elasticTitle(title: HTMLElement, onStretch: (row: number, index: number, manual: boolean) => void) {
	const rows = Array.from(title.querySelectorAll<HTMLElement>('.word'), (row, line) => ({
		row, width: 0, spare: 0,
		glyphs: Array.from(row.children, (node, index) => {
			const char = node.textContent!.toUpperCase();
			const [width, height, lean, tilt] = shape(char, line, index);
			return {node: node as HTMLElement, width, height, lean, tilt, size: 0, amount: 0, speed: 0};
		}),
	}));
	const letters = rows.flatMap(row => row.glyphs.map(g => g.node));
	let previous = -1;
	let countdown = 2.4;
	let manual = false;
	let target: HTMLElement | null = null;
	let moving = false;
	// Layout widths are measured before transforms, including the native
	// spacing. A font swap or viewport change only needs one new measurement.
	const resize = new ResizeObserver(() => {
		for (const line of rows) {
			line.width = line.row.offsetWidth;
			line.spare = Math.max(0, title.offsetWidth - line.width);
			for (const glyph of line.glyphs) glyph.size = glyph.node.offsetWidth;
		}
		if (target) moving = true;
	});
	for (const {row} of rows) resize.observe(row);

	function select(next: HTMLElement | null) {
		if (next === target) return;
		target = next;
		moving = true;
		if (next) {
			const index = letters.indexOf(next);
			const split = rows[0].glyphs.length;
			if (index < split) onStretch(0, index, manual);
			else onStretch(1, index - split, manual);
		}
	}

	function aim(node: Element | null) {
		const overWord = !!node?.closest('.word');
		if (!manual && !overWord) return;
		manual = overWord;
		countdown = 6;
		select(node?.closest<HTMLElement>('.word > span') ?? null);
	}

	function step(dt: number) {
		if (!manual && letters.length) {
			countdown -= dt;
			if (countdown <= 0) {
				const choices = previous < 0 ? letters.length : letters.length - 1;
				previous = (previous + 1 + Math.floor(Math.random() * choices)) % letters.length;
				select(letters[previous]);
				countdown += 6;
			} else if (target && countdown < 5.3) select(null);
		}
		if (!moving) return;
		moving = false;
		for (const {glyphs, width, spare} of rows) {
			if (!width) continue;
			let extra = 0;
			for (const g of glyphs) {
				const goal = Number(target === g.node);
				for (let left = dt; left > 0; left -= 1 / 120) {
					const h = Math.min(left, 1 / 120);
					g.speed += ((goal - g.amount) * 430 - 28 * g.speed) * h;
					g.amount += g.speed * h;
				}
				if (Math.abs(goal - g.amount) + Math.abs(g.speed) < .002) {
					g.amount = goal;
					g.speed = 0;
				} else moving = true;
				extra += g.size * g.amount * g.width;
			}
			// The first name may grow into the free space above the surname.
			// Distribute any remaining width across the whole line.
			const squeeze = (extra - Math.min(extra * .64, spare)) / width;
			let shift = 0;
			for (const g of glyphs) {
				const stretch = g.amount * g.width - squeeze;
				const dx = g.size * stretch;
				// Keep the type in the text paint pass. A perspective transform
				// would stretch a previously rasterized layer along with the glyph.
				const sx = 1 + stretch - .09 * g.amount;
				g.node.style.transform = extra ? `translateX(${shift + dx / 2}px)
					skew(${g.lean * g.amount}deg,${g.tilt * g.amount}deg) scale(${sx},${1 + g.height * g.amount})` : '';
				shift += dx;
			}
		}
	}

	function reset() {
		manual = false;
		countdown = 2.4;
		target = null;
		moving = false;
		for (const {glyphs} of rows) for (const g of glyphs) {
			g.speed = g.amount = 0;
			g.node.style.transform = '';
		}
	}
	return {aim, step, reset};
}
