import type {Plan} from '../data/stackPlans';
import {drawReceipts} from './stackReceipts';
import {silhouette} from './stackCountry';

type Point = [number, number];
type Paint = string | CanvasGradient;
type Kind = Plan['kind'];
const ns = 'http://www.w3.org/2000/svg';

// Draw each scale once. Only the camera and the moving cargo need to animate.
function drawScene(layer: HTMLElement, kind: Kind, level: number, ru: boolean, tills = 0) {
	const canvas = document.createElement('canvas');
	const traffic = document.createElementNS(ns, 'svg');
	traffic.setAttribute('viewBox', '0 0 1000 600');
	canvas.width = 1600;
	canvas.height = 960;
	layer.append(canvas, traffic);
	const c = canvas.getContext('2d')!;
	c.scale(1.6, 1.6);
	c.lineCap = c.lineJoin = 'round';
	if (kind === 'receipts') return drawReceipts(c, traffic, tills, ru);
	const accent = kind === 'delivery' ? '#47f3ce' : '#c7a1ff';
	const deep = '#096857';
	const light = '#ccfff1';
	let seed = 6299;
	const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

	function polygon(points: Point[], fill: Paint, edge?: string) {
		c.beginPath();
		for (const [x, y] of points) c.lineTo(x, y);
		c.closePath();
		c.fillStyle = fill;
		c.fill();
		if (edge) {
			c.strokeStyle = edge;
			c.lineWidth = 1;
			c.stroke();
		}
	}
	function line(points: Point[], ink: string, width = 1) {
		c.beginPath();
		for (const [x, y] of points) c.lineTo(x, y);
		c.strokeStyle = ink;
		c.lineWidth = width;
		c.stroke();
	}
	function dot(x: number, y: number, r: number, color: Paint) {
		c.beginPath();
		c.arc(x, y, r, 0, Math.PI * 2);
		c.fillStyle = color;
		c.fill();
	}
	function glow(x: number, y: number, r: number, color: string) {
		const halo = c.createRadialGradient(x, y, 0, x, y, r);
		halo.addColorStop(0, color);
		halo.addColorStop(1, color.slice(0, 7) + '00');
		dot(x, y, r, halo);
	}
	function text(str: string, x: number, y: number, size: number, color: string) {
		c.font = '800 ' + size + 'px Onest, sans-serif';
		c.textAlign = 'center';
		c.fillStyle = color;
		c.fillText(str, x, y);
	}
	function route(a: Point, b: Point, lift: number, ink = accent) {
		const d = 'M' + a.join(' ') + ' Q' + [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - lift, ...b].join(' ');
		const path = document.createElementNS(ns, 'path');
		path.setAttribute('d', d);
		path.setAttribute('stroke', ink);
		path.setAttribute('pathLength', '100');
		if (level === 1 && kind !== 'editor') {
			const cargo = document.createElementNS(ns, 'g');
			cargo.setAttribute('class', 'cargo-icon');
			cargo.style.offsetPath = 'path("' + d + '")';
			cargo.style.animationDelay = -random() * 3.2 + 's';
			const parts = [
				['M-14 -7L0 -14L14 -7L0 0Z', '#ffe3aa'],
				['M-14 -7L0 0V15L-14 8Z', '#f39b45'],
				['M0 0L14 -7V8L0 15Z', '#b76435'],
				['M-8 -10L6 -3V3L9 1V-5L-5 -12Z', '#fff9da'],
			];
			for (const [shape, fill] of parts) {
				const part = document.createElementNS(ns, 'path');
				part.setAttribute('d', shape);
				part.setAttribute('fill', fill);
				cargo.append(part);
			}
			traffic.append(path, cargo);
			return;
		}
		const pulse = path.cloneNode() as SVGPathElement;
		pulse.setAttribute('class', 'shipment');
		pulse.style.animationDelay = -random() * 2.2 + 's';
		traffic.append(path, pulse);
	}
	function beacon([x, y]: Point, size: number) {
		glow(x, y, size * 6, accent + '9f');
		dot(x, y, size * 1.65, deep);
		dot(x, y, size, light);
	}

	// All buildings, road markings and shop details share an isometric projection.
	const iso = (x: number, y: number, z = 0): Point => [(x - y) * 0.87, (x + y) * 0.43 - z];
	function slab(x: number, y: number, w: number, d: number, z: number, paint: Paint, edge?: string) {
		polygon([iso(x, y, z), iso(x + w, y, z), iso(x + w, y + d, z), iso(x, y + d, z)], paint, edge);
	}
	function box(x: number, y: number, w: number, d: number, z: number, h: number, top: string, front: string, side: string) {
		const a = iso(x, y + d, z),
			b = iso(x + w, y + d, z),
			e = iso(x + w, y, z);
		const A = iso(x, y + d, z + h),
			B = iso(x + w, y + d, z + h),
			E = iso(x + w, y, z + h);
		polygon([a, b, B, A], front);
		polygon([b, e, E, B], side);
		slab(x, y, w, d, z + h, top);
	}
	function tree(x: number, y: number, h: number) {
		const [u, v] = iso(x, y);
		slab(x - 9, y - 9, 24, 16, 0, '#0006');
		line(
			[
				[u, v],
				[u, v - h * 0.65],
			],
			'#674f39',
			h * 0.1
		);
		for (let i = 0; i < 3; i++) {
			const r = h * (0.34 - i * 0.054);
			const a = u + (i === 1 ? -0.13 : 0.06) * h,
				b = v - h * (0.47 + i * 0.18);
			dot(a, b, r, ['#10302c', '#205448', '#3f7359'][i]);
			dot(a - r * 0.25, b - r * 0.25, r * 0.65, ['#224e41', '#35755d', '#629979'][i]);
		}
	}
	function lamp(x: number, y: number, h: number) {
		const [u, v] = iso(x, y);
		glow(u, v, h * 0.78, '#ffd17450');
		line(
			[
				[u, v],
				[u, v - h],
			],
			'#171923',
			h * 0.055
		);
		dot(u, v - h, h * 0.08, '#fffed9');
		glow(u, v - h, h * 0.44, '#ffd277ad');
	}
	function shop() {
		box(-179, -128, 358, 267, -14, 14, '#413e47', '#262636', '#191c26');
		slab(-175, -125, 350, 260, 0, '#37323a', accent + '9c');
		for (let i = -160; i < 180; i += 24) line([iso(i, -125), iso(i, 135)], '#ffffff16');
		for (let i = -120; i < 135; i += 24) line([iso(-175, i), iso(175, i)], '#ffffff16');
		glow(0, 46, 160, accent + '54');
		box(-117, -94, 226, 151, 0, 119, '#54433c', '#543828', '#332b34');
		for (let i = 3; i < 118; i += 7) {
			line([iso(-117, 57, i), iso(109, 57, i)], '#100d124a');
			line([iso(109, 57, i), iso(109, -94, i)], '#100d1260');
		}
		for (const [x, y, dir, cols] of [
			[-111, 57, 1, 6],
			[109, 48, -1, 4],
		]) {
			c.save();
			const [u, v] = iso(x, y);
			c.transform(0.87, 0.43 * dir, 0, 1, u, v);
			for (let i = 0; i < cols; i++) {
				const k = i * 35;
				const glass = c.createLinearGradient(0, -81, 0, -6);
				glass.addColorStop(0, '#fff7b5');
				glass.addColorStop(0.6, '#ffb552');
				glass.addColorStop(1, '#d76f28');
				c.fillStyle = '#1b1b24';
				c.fillRect(k, -84, 35, 83);
				c.fillStyle = glass;
				c.fillRect(k + 3, -80, 30, dir === 1 && i === 2 ? 78 : 68);
				for (let r = 0; r < 3; r++) {
					c.fillStyle = '#91532dbc';
					c.fillRect(k + 3, -34 + 10 * r, 30, 2);
					for (let j = 0; j < 4; j++) c.fillRect(k + 5 + j * 7, -41 + 10 * r, 5, 6);
				}
				c.fillStyle = '#fff9ce53';
				c.fillRect(k + 7, -79, 6, 66);
				c.fillStyle = '#3d2922';
				c.fillRect(k + 3, -65, 30, 2);
				dot(k + 17, -57, 3.8, '#ffffe2');
			}
			if (dir === 1) {
				c.fillStyle = '#251f25';
				c.fillRect(-6, -118, 226, 32);
				text(ru ? 'М А Р К Е Т' : 'M A R K E T', 108, -94, 22, light);
				c.fillStyle = accent;
				c.fillRect(-6, -88, 226, 2);
			}
			c.restore();
		}
		box(-122, -99, 236, 161, 118, 7, '#64606a', '#25242c', '#14171e');
		slab(-114, -91, 220, 145, 126, '#353441', accent);
		for (const x of [-76, -34]) {
			box(x, -57, 31, 34, 126, 11, '#767584', '#494956', '#242333');
			for (let j = 0; j < 6; j++) line([iso(x + 5, -52 + j * 4, 137), iso(x + 26, -52 + j * 4, 137)], '#343443', 2);
		}
		for (let i = 0; i < 16; i++) {
			const x = -122 + i * 14.75;
			polygon([iso(x, 57, 86), iso(x + 15, 57, 86), iso(x + 15, 88, 75), iso(x, 88, 75)], i % 2 ? accent : '#fff2d6');
			polygon([iso(x, 88, 75), iso(x + 15, 88, 75), iso(x + 15, 88, 65), iso(x, 88, 65)], i % 2 ? deep : '#d1bea8');
		}
		for (const x of [-83, 57]) {
			box(x - 11, 89, 29, 25, 0, 22, '#f1bd76', '#b87442', '#8d5832');
			slab(x, 89, 5, 25, 22, '#fff2c5');
			box(x - 6, 92, 19, 17, 22, 16, '#ffe9b2', '#d59256', '#985d35');
			slab(x + 1, 92, 4, 17, 38, '#fff7cb');
		}
		tree(-145, 35, 90);
		tree(-145, 88, 64);
		tree(145, -64, 85);
		lamp(-117, 118, 56);
		lamp(145, 91, 62);
		// Hanging round shop sign.
		const [u, v] = iso(99, 64, 108);
		line(
			[
				[u, v],
				[u - 38, v + 18],
			],
			'#26202a',
			5
		);
		glow(u - 38, v + 33, 38, accent + '8f');
		dot(u - 38, v + 33, 19, accent);
		dot(u - 38, v + 33, 16, '#1c1c25');
		c.strokeStyle = light;
		c.lineWidth = 2;
		c.strokeRect(u - 46, v + 29, 16, 13);
		line(
			[
				[u - 42, v + 31],
				[u - 42, v + 25],
				[u - 34, v + 25],
				[u - 34, v + 31],
			],
			light,
			2
		);
	}
	function neighborhood(city: boolean) {
		const n = city ? 12 : 3;
		const unit = city ? 24 : 96;
		const center = city ? 316 : 335;
		const project = (x: number, y: number, h = 0): Point => {
			const [u, v] = iso(x * unit, y * unit, h);
			return [500 + u, center + v];
		};
		c.save();
		c.translate(500, center);
		for (let i = -n; i <= n + 1; i++) {
			const t = (i - 0.5) * unit;
			for (const axis of [0, 1]) {
				const ends: Point[] = [-n - 0.6, n + 0.6].map(k => (axis ? iso(k * unit, t) : iso(t, k * unit)));
				line(ends, '#192835', unit * 0.24);
				line(ends, '#b3d2c53d', 0.8);
			}
		}
		if (city) {
			const river: Point[] = Array.from({length: 48}, (_, i) => [-475 + 20 * i, -86 + Math.sin(i * 0.27) * 39 - i * 0.36]);
			line(river, '#366580', 37);
			line(river, '#103b56', 34);
			line(river, '#154b69', 22);
			for (let i = 5; i < 45; i += 7) {
				const [u, v] = river[i];
				line(
					[
						[u - 13, v + 30],
						[u + 13, v - 30],
					],
					'#747884',
					8
				);
				line(
					[
						[u - 13, v + 30],
						[u + 13, v - 30],
					],
					'#293341',
					5
				);
			}
		}
		for (let sum = -2 * n; sum <= 2 * n; sum++)
			for (let i = -n; i <= n; i++) {
				const j = sum - i;
				if (Math.abs(j) > n) continue;
				const [u, v] = iso(i * unit, j * unit);
				if (city && Math.abs(v + 86 - Math.sin((u + 475) * 0.0135) * 39 + (u + 475) * 0.018) < 20) continue;
				c.save();
				c.translate(u, v);
				if (!city && Math.abs(i) + Math.abs(j) === 1) {
					slab(-39, -39, 78, 78, 0, '#1c3736', '#3b5354');
					slab(-4, -39, 8, 78, 0, '#515453');
					slab(-39, -4, 78, 8, 0, '#515453');
					for (const [u, v] of [
						[-26, 15],
						[24, -25],
						[-25, -21],
						[22, 21],
					])
						tree(u, v, 18 + random() * 11);
					lamp(7, 28, 26);
				} else if (i === 0 && j === 0) {
					const scale = city ? unit / 450 : 0.31;
					c.scale(scale, scale);
					shop();
				} else {
					const a = unit * 0.4;
					slab(-a, -a, a * 2, a * 2, 0, '#2a3840', '#39505a');
					const tower = city && i * i + j * j < 32;
					const plaza = !city && Math.abs(i) <= 1 && Math.abs(j) <= 1;
					const height = unit * (tower ? 0.75 + random() * 2.9 : plaza ? 0.15 : 0.18 + random() * 0.56);
					const windows = city ? 3 : 6;
					const w = unit * (0.37 + random() * 0.22);
					box(-w / 2, -w / 2, w, w, 0, height, tower ? '#78969f' : '#53717d', '#213348', '#142532');
					box(-w * 0.26, -w * 0.22, w * 0.39, w * 0.33, height, w * 0.1, '#78929c', '#455468', '#233646');
					for (let r = 1; r < height / (city ? 4 : 9); r++)
						for (let k = 0; k < windows; k++) {
							const offset = w * ((k + 0.55) / windows - 0.5),
								h = r * (city ? 4 : 9);
							for (const side of [0, 1]) {
								const [x, y] = side ? iso(w * 0.5, offset, h) : iso(offset, w * 0.5, h);
								c.fillStyle = random() > 0.66 ? (random() > 0.6 ? '#ffcd87' : accent) : '#80a0ae4f';
								c.fillRect(x - 1, y - 1, city ? 1.7 : 3.7, city ? 1.3 : 4);
							}
						}
					if (!city) {
						tree(a * 0.7, a * 0.78, 28);
						tree(-a * 0.8, a * 0.71, 22);
						if ((i + j) % 3 === 0) lamp(-a, -a, height + 12);
						if (random() > 0.6) {
							box(-27, 43, 20, 10, 0, 6, random() > 0.5 ? '#b65032' : '#94adba', '#4b4343', '#1c252d');
							box(-24, 43, 10, 10, 6, 3, '#828f9f', '#332c3d', '#303142');
							dot(...iso(-6, 45, 3), 1.6, '#ffeebc');
						}
					}
				}
				c.restore();
			}
		c.restore();
		const hub = project(0, 0, city ? 11 : 46);
		const stops: Point[] = city
			? [
					[-6, 5],
					[2, 11],
					[9, 4],
					[9, -7],
					[-5, -11],
					[-10, 1],
					[4, -8],
					[-1, 7],
					[2, -4],
					[-8, -7],
					[6, 0],
					[-4, 3],
				]
			: [
					[-3, 1],
					[1, -3],
					[2, 1],
					[0, 3],
				];
		for (const [x, y] of stops) {
			const dest = project(x, y, city ? 17 : 45);
			beacon(dest, city ? 4 : 6);
			route(hub, dest, city ? 80 : 115);
		}
		beacon(hub, 7);
	}
	function country() {
		const land = new Path2D(silhouette);
		c.save();
		c.translate(0, 7);
		c.fillStyle = '#10504b';
		c.fill(land);
		c.restore();
		c.fillStyle = '#103638';
		c.fill(land);
		c.save();
		c.clip(land);
		for (let y = 44; y < 545; y += 6)
			for (let x = 45; x < 955; x += 6) {
				dot(x, y, 0.75 + random(), accent + (random() < 0.5 ? '44' : '26'));
			}
		for (let i = 0; i < 165; i++) glow(60 + random() * 880, 270 + random() * 233, 4 + random() * 15, accent + '47');
		c.restore();
		c.strokeStyle = accent;
		c.lineWidth = 1.6;
		c.stroke(land);
		const stops: Point[] = [
			[189, 251],
			[203, 186],
			[93, 352],
			[245, 308],
			[274, 347],
			[316, 344],
			[441, 422],
			[376, 401],
			[510, 421],
			[586, 472],
			[719, 312],
			[834, 523],
			[828, 456],
			[835, 269],
			[505, 251],
			[402, 258],
			[288, 189],
			[186, 340],
			[659, 463],
		];
		for (const [a, b] of [
			[0, 1],
			[0, 2],
			[0, 3],
			[0, 5],
			[0, 6],
			[1, 16],
			[2, 17],
			[3, 4],
			[4, 5],
			[5, 7],
			[7, 6],
			[6, 8],
			[6, 14],
			[5, 15],
			[8, 9],
			[8, 10],
			[9, 18],
			[10, 13],
			[10, 12],
			[12, 11],
			[18, 11],
			[16, 15],
		]) {
			route(stops[a], stops[b], 24 + Math.abs(stops[a][0] - stops[b][0]) * 0.42);
		}
		stops.forEach((point, i) => beacon(point, [0, 6, 11].includes(i) ? 7 : 4));
		for (const [i, name] of [
			[0, ru ? 'Москва' : 'Moscow'],
			[6, ru ? 'Новосибирск' : 'Novosibirsk'],
			[11, ru ? 'Владивосток' : 'Vladivostok'],
		] as const) {
			const [x, y] = stops[i];
			text(name, x, y + 36, 25, '#ffffff');
		}
	}
	function newsroom() {
		function sheet(x: number, y: number, scale: number, angle: number) {
			c.save();
			c.translate(x, y);
			c.rotate(angle);
			c.scale(scale, scale);
			c.fillStyle = '#100926';
			c.fillRect(-168, -202, 356, 436);
			c.fillStyle = '#e7e2ff';
			c.beginPath();
			c.roundRect(-178, -219, 356, 438, 13);
			c.fill();
			c.fillStyle = '#8052e7';
			c.fillRect(-142, -176, 70, 7);
			text('Aa', -88, -77, 77, '#261e41');
			for (let i = 0; i < 10; i++) {
				c.fillStyle = i === 3 ? '#8966d6' : '#b4adcb';
				c.fillRect(-139, -35 + i * 21, 120 + random() * 155, 7);
			}
			c.fillStyle = '#b190fc';
			c.fillRect(-142, 23, 136, 18);
			line(
				[
					[-142, 46],
					[-6, 46],
				],
				'#623aaa',
				4
			);
			c.restore();
		}
		glow(500, 300, 340, '#853dea65');
		if (!level) {
			sheet(500, 300, 1.08, -0.09);
			c.save();
			c.translate(639, 315);
			c.rotate(0.06);
			c.fillStyle = '#51339c';
			c.beginPath();
			c.roundRect(-159, -52, 318, 104, 15);
			c.fill();
			text(ru ? 'иддея   →   идея' : 'ideea   →   idea', 0, 9, 33, '#f3edff');
			c.restore();
			return;
		}
		const colors = ['#c7a1ff', '#66dffd', '#ffa987', '#a4efbb', '#ff95cb', '#ffcf69'];
		// Show the people working on one shared document before zooming out
		// to the separate titles and their teams of writers.
		if (level === 1) {
			sheet(500, 300, 0.68, -0.08);
			const editors: Point[] = [
				[210, 145],
				[802, 148],
				[196, 447],
				[780, 446],
			];
			editors.forEach(([x, y], i) => {
				const color = colors[i];
				const dir = x < 500 ? 1 : -1;
				route([x + dir * 56, y], [500 - dir * 123, 235 + i * 48], 43, color);
				glow(x, y, 104, color + '47');
				dot(x, y, 55, color);
				dot(x, y, 51, '#231c39');
				dot(x, y - 14, 17, color);
				c.beginPath();
				c.ellipse(x, y + 21, 28, 17, 0, Math.PI, 0);
				c.fillStyle = color;
				c.fill();
				polygon(
					[
						[x + dir * 34, y + 33],
						[x + dir * 80, y + 54],
						[x + dir * 58, y + 61],
						[x + dir * 52, y + 80],
					],
					color
				);
			});
			return;
		}

		const platform = level === 3;
		const issues: Point[] = platform
			? [
					[205, 160],
					[500, 124],
					[795, 160],
					[793, 438],
					[500, 476],
					[205, 438],
				]
			: [
					[204, 300],
					[500, 300],
					[796, 300],
				];
		for (const [i, [x, y]] of issues.entries()) {
			const ink = colors[i];
			const r = platform ? 88 : 168;
			glow(x, y, r * 1.6, ink + '5f');
			if (platform) {
				const angle = Math.atan2(y - 300, x - 500);
				const point = (dist: number): Point => [500 + Math.cos(angle) * dist, 300 + Math.sin(angle) * dist];
				route(point(46), point(Math.hypot(x - 500, y - 300) - 47), 17, ink);
			} else if (i > 0) route([x - 222, y], [x - 76, y], 42, ink);
			for (let j = 0; j < 4; j++) {
				const a = (j % 2 ? 0.99 : -0.99) + (j >= 2 ? Math.PI : 0);
				const pos = (k: number): Point => [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k];
				route(pos(0.47), pos(0.85), 0, ink);
				const [u, v] = pos(1.13);
				sheet(u, v, platform ? 0.126 : 0.23, Math.cos(a) * 0.26);
			}
			c.save();
			c.translate(x, y);
			if (platform) c.scale(0.56, 0.56);
			c.fillStyle = '#1b162c';
			c.fillRect(-68, -81, 143, 173);
			c.fillStyle = ink;
			c.fillRect(-69, -85, 138, 170);
			c.fillStyle = '#211a36';
			c.fillRect(-52, 9, 104, 50);
			dot(19, 31, 14, ink);
			polygon(
				[
					[-51, 59],
					[-22, 25],
					[8, 59],
				],
				ink
			);
			text((ru ? ['Аа', 'Бб', 'Вв', 'Гг', 'Дд', 'Ее'] : ['Aa', 'Bb', 'Cc', 'Dd', 'Ee', 'Ff'])[i], 0, -17, 54, '#211a36');
			c.restore();
		}
		if (platform) {
			glow(500, 300, 100, '#b576ff90');
			dot(500, 300, 48, accent);
			dot(500, 300, 43, '#221835');
			polygon(
				[
					[500, 266],
					[510, 290],
					[534, 300],
					[510, 310],
					[500, 334],
					[490, 310],
					[466, 300],
					[490, 290],
				],
				'#fff9ef'
			);
		}
	}
	if (kind === 'editor') newsroom();
	else if (level === 3) country();
	else if (level) neighborhood(level === 2);
	else {
		c.save();
		c.translate(500, 348);
		c.scale(1.46, 1.46);
		shop();
		c.restore();
		route([247, 416], [516, 543], -21);
		route([516, 543], [785, 409], -21);
	}
}

export function setWorld(view: HTMLElement, kind: Kind, level: number, reduced: boolean, tills?: number) {
	const old = view.lastElementChild as HTMLElement | null;
	const layer = document.createElement('div');
	layer.className = 'plan-scene';
	layer.dataset.kind = kind;
	layer.dataset.zoom = String(level);
	drawScene(layer, kind, level, document.documentElement.lang === 'ru', tills);
	view.replaceChildren(layer);
	if (reduced) return;
	if (!old || old.dataset.kind !== kind) {
		layer.animate(
			[
				{transform: 'scale(.83)', opacity: 0},
				{transform: 'scale(1)', opacity: 1},
			],
			{duration: 510, easing: 'ease-out'}
		);
		return;
	}

	// Both views use the same camera. Match the size and position of the shop
	// at the join, then follow the city to its position on the country map.
	for (const animation of old.getAnimations()) animation.cancel();
	view.prepend(old);
	const previous = Number(old.dataset.zoom);
	const out = level > previous;
	const near = out ? old : layer;
	const far = out ? layer : old;
	const street = kind === 'delivery';
	const ratios = kind === 'receipts' ? [1.23, 1 / 0.87, 0.87 / 0.75] : street ? [1.46 / 0.31, 4, 4] : [2.4, 2, 2];
	const zoom = (ratios[Math.min(level, previous)] * near.offsetWidth) / far.offsetWidth;
	// The join follows the same world point even if the two canvases have different widths.
	function anchor(scene: HTMLElement) {
		const index = Number(scene.dataset.zoom);
		const x = kind === 'receipts' && !index ? 713 : street && index === 3 ? 441 : 500;
		const y = kind === 'receipts' ? (index ? 411 : 309) : street ? [348, 335, 316, 422][index] : 300;
		scene.style.transformOrigin = x / 10 + '% ' + y / 6 + '%';
		return [((x - 500) * scene.offsetWidth) / 1000, ((y - 300) * scene.offsetHeight) / 600];
	}
	const [x, y] = anchor(near);
	const [u, v] = anchor(far);
	const pan = (sign: number) => 'translate(' + (u - x) * sign + 'px,' + (v - y) * sign + 'px)';
	near.style.zIndex = '1';
	far.style.zIndex = '0';
	const options: KeyframeAnimationOptions = {
		duration: 1050,
		easing: 'cubic-bezier(.36,.03,.18,1)',
		direction: out ? 'normal' : 'reverse',
	};
	const closeup = near.animate(
		[
			{transform: 'translate(0,0) scale(1)', opacity: 1},
			{opacity: 1, offset: 0.46},
			{transform: pan(1) + ' scale(' + 1 / zoom + ')', opacity: 0},
		],
		options
	);
	const landscape = far.animate(
		[
			{transform: pan(-1) + ' scale(' + zoom + ')', opacity: 0},
			{opacity: 1, offset: 0.58},
			{transform: 'translate(0,0) scale(1)', opacity: 1},
		],
		options
	);
	(out ? closeup : landscape).onfinish = () => old.remove();
}
