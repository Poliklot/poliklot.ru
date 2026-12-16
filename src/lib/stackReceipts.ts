const ns = 'http://www.w3.org/2000/svg';
type Point = [number, number];

// Each counter has a place even at 1,200 stores. Group the smaller terminals
// behind a full-size register so only the incoming paper needs to move.
export function receiptLayout(tills: number) {
	const single = tills === 1;
	const lanes = single ? 1 : 12;
	const perLane = tills / lanes;
	const archive: Point = single ? [713, 309] : [500, 411];
	const radius = single ? 0 : perLane === 1 ? 0.94 : perLane === 10 ? 0.75 : 0.61;
	const arc = (slot: number, r: number): Point => {
		const angle = Math.PI * ((slot / lanes) * 1.08 - 0.04);
		return [500 - 438 * r * Math.cos(angle), 422 - 378 * r * Math.sin(angle)];
	};
	const groups = Array.from({length: lanes}, (_, i) => {
		const till: Point = single ? [232, 315] : arc(i + 0.5, radius);
		const others: Point[] = [];
		const columns = perLane === 10 ? 3 : 11;
		const rows = (perLane - 1) / columns;
		for (let row = 0; row < rows; row++) {
			for (let col = 0; col < columns; col++) {
				others.push(arc(i + 0.08 + (0.84 * (col + 0.5)) / columns, radius + 0.1 + (row * 0.31) / rows));
			}
		}
		return {till, others};
	});
	return {archive, groups};
}

export function drawReceipts(c: CanvasRenderingContext2D, traffic: SVGSVGElement, tills: number, ru: boolean) {
	const single = tills === 1;
	const {archive, groups} = receiptLayout(tills);
	const size = single ? 1.22 : tills === 12 ? 0.36 : tills === 120 ? 0.265 : 0.21;
	const drawer = single ? 1.23 : tills === 12 ? 1 : tills === 120 ? 0.87 : 0.75;
	const copies = single ? 2 : tills === 12 ? 1 : tills === 120 ? 2 : 3;

	function rect(x: number, y: number, w: number, h: number, radius: number, paint: string | CanvasGradient) {
		c.beginPath();
		c.roundRect(x, y, w, h, radius);
		c.fillStyle = paint;
		c.fill();
	}
	function metal(y: number, height: number, ...colors: string[]) {
		const gradient = c.createLinearGradient(0, y, 0, y + height);
		colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
		return gradient;
	}
	function glow(x: number, y: number, r: number, color: string) {
		const light = c.createRadialGradient(x, y, 0, x, y, r);
		light.addColorStop(0, color);
		light.addColorStop(1, '#ff782000');
		rect(x - r, y - r, r * 2, r * 2, r, light);
	}
	function register([x, y]: Point) {
		c.save();
		c.translate(x, y);
		c.scale(size, size);
		glow(0, 0, 162, '#ff934544');
		// Customer display, printer and numbered keys.
		rect(-76, -63, 29, 60, 5, '#4e4b54');
		rect(-116, -121, 123, 76, 11, '#aba8a6');
		rect(-116, -118, 123, 76, 11, '#332e37');
		rect(-108, -110, 107, 58, 6, '#10151d');
		rect(-104, -106, 99, 50, 5, metal(-106, 50, '#17544c', '#132c31'));
		c.fillStyle = '#91ffe0';
		c.font = 'bold 27px monospace';
		c.fillText(ru ? '340 ₽' : '$4.50', -95, -71);
		rect(14, -66, 94, 83, 10, metal(-66, 83, '#99949c', '#37323e'));
		rect(20, -54, 82, 11, 4, '#100d17');
		rect(29, -106, 64, 58, 2, metal(-106, 58, '#fcfff8', '#fbdcb1', '#c4a475'));
		for (let i = 0; i < 5; i++) rect(36, -99 + i * 9, i % 2 ? 34 : 49, 3, 1, '#886345');
		rect(-121, -27, 242, 135, 13, metal(-27, 135, '#ffa453', '#8d391e', '#491919'));
		rect(-117, 41, 234, 64, 10, metal(41, 64, '#3b3339', '#1a1820'));
		rect(-110, 65, 220, 32, 5, '#4a4247');
		rect(-106, 68, 212, 27, 4, '#29252b');
		rect(-34, 69, 68, 9, 3, '#ccc0b4');
		rect(79, 78, 15, 5, 2, '#90ffd9');
		rect(-118, -24, 236, 80, 10, metal(-24, 80, '#847982', '#463e45', '#181920'));
		rect(-104, -15, 92, 44, 5, '#141920');
		rect(-99, -10, 82, 34, 4, '#502f21');
		rect(-81, -1, 35, 18, 5, '#ffe1a3');
		rect(-51, 1, 13, 12, 4, '#ffe1a3');
		rect(-46, 4, 5, 6, 2, '#593421');
		rect(-87, 19, 49, 3, 1, '#ffe1a3');
		for (let row = 0; row < 3; row++)
			for (let key = 0; key < 5; key++) {
				const u = -1 + key * 22,
					v = -15 + row * 20;
				rect(u, v, 17, 17, 3, '#1b1621');
				rect(u, v, 17, 13, 3, key === 4 ? '#ff8b38' : row === 0 ? '#aaa4a0' : '#ede7d7');
			}
		c.restore();
	}

	// The dark opening is the target of every flight, including during zoom.
	function cabinet() {
		c.save();
		c.translate(...archive);
		c.scale(drawer, drawer);
		glow(0, 10, 221, '#f6601577');
		rect(-154, -85, 308, 226, 16, metal(-85, 226, '#ea9a52', '#a64a1a', '#57210f'));
		rect(-147, -79, 294, 141, 11, '#381821');
		for (let i = 0; i < 4; i++) {
			const top = -111 + i * 21;
			const color = ['#b77937', '#ffb04e', '#ffd37b', '#fff5cf'][i];
			rect(-126 + (i % 2) * 7, top, 244, 84, 5, color);
			rect(-112 + i * 55, top - 12, 54, 18, 4, color);
			rect(-104, top + 8, 177 - i * 21, 4, 2, '#73452d88');
		}
		rect(-164, -24, 328, 162, 12, metal(-24, 162, '#ffe09b', '#e48332', '#a14519', '#63210e'));
		rect(-156, 19, 312, 110, 8, metal(19, 110, '#ffc45c', '#d15f22', '#a44619'));
		rect(-142, 29, 284, 91, 7, '#833917');
		rect(-139, 31, 278, 86, 6, metal(31, 86, '#e88932', '#b8541d'));
		rect(-120, -10, 240, 23, 11, '#9b3b0d');
		rect(-117, -7, 234, 17, 8, '#261617');
		rect(-108, -3, 216, 5, 2, '#ffce61');
		glow(0, -2, 114, '#ffd56e91');
		rect(-80, 44, 160, 50, 5, '#643019');
		rect(-78, 42, 156, 48, 5, metal(42, 48, '#fff5b9', '#d19751'));
		rect(-72, 47, 144, 36, 3, '#3b2521');
		c.font = '800 24px Onest, sans-serif';
		c.textAlign = 'center';
		c.fillStyle = '#fff0c9';
		c.fillText(ru ? 'АРХИВ' : 'ARCHIVE', 0, 74);
		for (const x of [-118, 118]) rect(x - 5, 62, 10, 10, 5, '#ffca75');
		rect(-56, 103, 112, 8, 4, '#823d1f');
		c.restore();
	}

	// Reuse a single sharp vector receipt across flights.
	const paper = document.createElementNS(ns, 'g');
	paper.id = 'stack-receipt-' + tills;
	const outline = document.createElementNS(ns, 'path');
	outline.setAttribute('d', 'M-22 -32H22V32L16 28L10 32L4 28L-2 32L-8 28L-14 32L-22 28Z');
	outline.setAttribute('fill', '#fff8dc');
	outline.setAttribute('stroke', '#f79443');
	outline.setAttribute('stroke-width', '1.5');
	const print = document.createElementNS(ns, 'path');
	print.setAttribute(
		'd',
		'M-15 -24H3V-19H-15Z M-15 -12H15V-10H-15Z M-15 -6H4V-4H-15Z M9 -6H15V-4H9Z M-15 0H15V2H-15Z M-15 6H2V8H-15Z M-15 13H-13V23H-15Z M-11 13H-7V23H-11Z M-5 13H-3V23H-5Z M0 13H4V23H0Z M6 13H7V23H6Z M9 13H12V23H9Z M14 13H15V23H14Z'
	);
	print.setAttribute('fill', '#553b34');
	const defs = document.createElementNS(ns, 'defs');
	paper.append(outline, print);
	defs.append(paper);
	traffic.append(defs);
	cabinet();
	groups.forEach(({till, others}, i) => {
		const unit = tills === 120 ? 14 : 6;
		for (const [j, [x, y]] of others.entries()) {
			rect(x - unit * 0.65, y - unit * 0.47, unit * 1.3, unit, 0.2 * unit, '#744225');
			rect(x - unit * 0.5, y - unit * 0.42, unit, unit * 0.5, 0.1 * unit, (i + j) % 5 === 0 ? '#7ce4c2' : '#ffb761');
			rect(x - unit * 0.45, y + unit * 0.25, unit * 0.9, 0.14 * unit, 1, '#df9051');
		}
		register(till);
		const x = till[0] + size * 60,
			y = till[1] - size * 85;
		const dx = single ? 0 : (i - 5.5) * 16;
		const [u, v] = archive;
		const end = u + dx * drawer;
		const lift = single ? -103 : Math.min(y + 54, v - 112);
		const path = 'M' + x + ' ' + y + ' Q' + (x + end) / 2 + ' ' + lift + ' ' + end + ' ' + v;
		c.strokeStyle = single ? '#ffa253bc' : '#ff9b4a66';
		c.lineWidth = single ? 3 : 2;
		c.setLineDash([6, 8]);
		c.stroke(new Path2D(path));
		c.setLineDash([]);
		for (let n = 0; n < copies; n++) {
			const phase = (i * 0.618 + n / copies + 0.27) % 1;
			const slip = document.createElementNS(ns, 'g');
			slip.setAttribute('class', 'receipt-flight');
			slip.style.offsetPath = 'path("' + path + '")';
			slip.style.setProperty('--progress', phase * 100 + '%');
			const duration = [0, 3.8, 2.9, 2.25][copies] * (single ? 1.38 : 1);
			slip.style.animationDuration = duration + 's';
			slip.style.animationDelay = -duration * phase + 's';
			const icon = document.createElementNS(ns, 'use');
			icon.setAttribute('href', '#' + paper.id);
			icon.setAttribute('transform', 'scale(' + (single ? 1.59 : 0.84 / copies ** 0.42) + ')');
			slip.append(icon);
			traffic.append(slip);
		}
	});
}
