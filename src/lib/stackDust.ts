type Particle = {x: number; y: number; vx: number; vy: number; life: number; color: string};

// A low-resolution light layer. All interactive artwork stays in the SVG buttons.
export function stackDust(canvas: HTMLCanvasElement) {
	const ctx = canvas.getContext('2d');
	let motes: {x: number; y: number; phase: number; size: number}[] = [];
	const sparks: Particle[] = [];
	const amber = '#ff7134';

	function resize(width: number, height: number) {
		canvas.width = width;
		canvas.height = height;
		motes = Array.from({length: Math.round(width * height / 2600)}, (_, i) => ({
			x: width * (i * .618034 % 1), y: height * (i * .47141 % 1),
			size: .45 + (i * .56984 % 1) ** 4 * 1.15, phase: i * 1.375,
		}));
	}

	function spray(x: number, y: number, speed: number, color: string) {
		const a = Math.random() * Math.PI * 2;
		sparks.push({x, y, vx: speed * Math.cos(a), vy: speed * Math.sin(a), life: 1, color});
	}
	function burst() {
		for (let i = 0; i < 154; i++) {
			spray(canvas.width / 2, canvas.height / 2, 220 + Math.random() * canvas.width, i % 4 ? amber : '#ffebbd');
		}
	}
	function paint(time: number, dt: number, x: number, y: number, source?: {x: number; y: number; el: HTMLElement}) {
		if (!ctx) return;
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		for (const p of motes) {
			const phase = p.phase + time * .55;
			ctx.fillStyle = p.phase % 3 < 1 ? '#ffdcc8' : amber;
			ctx.globalAlpha = .26 + .22 * Math.sin(phase * 2.4);
			ctx.fillRect(p.x + Math.cos(phase) * 12 + x * 30 * p.size,
				p.y + Math.sin(phase) * 11 + y * 30 * p.size, p.size, p.size);
		}
		if (source && dt > 0) {
			const color = source.el.style.getPropertyValue('--brand');
			for (let i = 0; i < 2; i++) spray(source.x, source.y, 100 + Math.random() * 170, color);
		}
		for (let i = sparks.length - 1; i >= 0; i--) {
			const p = sparks[i];
			p.life -= dt * 1.45;
			if (p.life <= 0) { sparks.splice(i, 1); continue; }
			const drag = Math.exp(-1.7 * dt);
			p.vx *= drag; p.vy *= drag;
			p.x += p.vx * dt; p.y += p.vy * dt;
			ctx.strokeStyle = p.color;
			ctx.lineWidth = 1.8 * p.life;
			ctx.globalAlpha = p.life;
			ctx.beginPath();
			ctx.moveTo(p.x, p.y);
			ctx.lineTo(p.x + p.vx * .022, p.y + p.vy * .022);
			ctx.stroke();
		}
	}
	return {resize, paint, burst};
}
