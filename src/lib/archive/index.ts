import common from './common.glsl?raw';
import bookVertex from './book.vert?raw';
import bookFragment from './book.frag?raw';
import paperVertex from './paper.vert?raw';
import paperFragment from './paper.frag?raw';
import dustVertex from './dust.vert?raw';
import dustFragment from './dust.frag?raw';

// Follow the top edge of the bound pages in archive.webp. Everything above
// this contour is replaced by free sheets, so nothing stays frozen behind them.
const binding = `M0 500 L176 485 214 489 207 469 243 479 214 440 250 453 249 433 303 454
	Q265 426 253 403 L333 428 Q285 407 273 340 Q310 381 359 394 L347 339
	C380 388 560 390 650 482 L636 389 C551 343 449 389 403 286 Q380 249 337 263
	C395 202 578 243 654 384 C738 440 731 485 747 537
	C759 426 880 395 939 313 L946 380 Q1018 354 1072 293 L1021 365 1179 276
	C1132 340 1188 388 1102 431 Q1205 426 1251 392 L1230 428 1260 407 1268 444
	L1288 442 1319 458 1300 468 1325 466 1354 490 1396 483 1536 490 V1024 H0Z`;

function renderBook(gl: WebGL2RenderingContext, image: HTMLImageElement) {
	const plate = document.createElement('canvas');
	plate.width = 1536;
	plate.height = 1024;
	const c = plate.getContext('2d')!;
	c.save();
	c.clip(new Path2D(binding));
	c.drawImage(image, 0, 0);
	c.restore();
	// Reuse the empty corner above the binding for the particle stencil.
	// Trace the actual 56 × 48 header insignia, including its cutouts.
	const mark = new Path2D();
	for (const path of document.querySelectorAll('.brand-mark svg path')) {
		mark.addPath(new Path2D(path.getAttribute('d')!));
	}
	c.scale(4, 4);
	c.fill(mark, 'evenodd');
	gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
	gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, plate);
	gl.generateMipmap(gl.TEXTURE_2D);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

	const hand = new Float32Array(3);
	const turn = new Float32Array(4);
	let time = 0, energy = 0;
	function layer(vertex: string, fragment: string) {
		const program = gl.createProgram();
		for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
			const shader = gl.createShader(type);
			if (!shader) throw new Error('Book shader unavailable');
			gl.shaderSource(shader, common + source);
			gl.compileShader(shader);
			gl.attachShader(program, shader);
			gl.deleteShader(shader);
		}
		gl.linkProgram(program);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
			throw new Error(gl.getAttachedShaders(program)?.map(s => gl.getShaderInfoLog(s)).join(' ') || gl.getProgramInfoLog(program) || 'Book shader failed');
		}
		const clock = gl.getUniformLocation(program, 'time');
		const pointer = gl.getUniformLocation(program, 'hand');
		const pages = gl.getUniformLocation(program, 'turn');
		const density = gl.getUniformLocation(program, 'density');
		const draw = () => {
			gl.useProgram(program);
			gl.uniform1f(clock, time);
			gl.uniform3fv(pointer, hand);
			gl.uniform4fv(pages, turn);
			if (density) gl.uniform1f(density, gl.canvas.width / 1536);
		};
		return {program, draw};
	}
	const book = layer(bookVertex, bookFragment);
	const sky = gl.getUniformLocation(book.program, 'sky');
	const paper = layer(paperVertex, paperFragment);
	const dust = layer(dustVertex, dustFragment);

	return (dt: number, x: number, y: number, hover: boolean, gust: number) => {
		const follow = 1 - Math.exp(-7 * dt);
		hand[0] += (x - hand[0]) * follow;
		hand[1] += (y - hand[1]) * follow;
		hand[2] += (Number(hover) - hand[2]) * follow;
		energy = Math.max(gust, energy * Math.exp(-2.2 * dt));
		turn[2] += (energy - turn[2]) * (1 - Math.exp(-24 * dt));
		const step = dt * (1 + turn[2] * 1.65);
		time += step;
		// Finish the current fan before reversing the direction of the binding.
		turn[0] += step / 1.85;
		if (!turn[1] || turn[0] > 3.2 || (gust && turn[0] > 1.45)) {
			turn[0] = 0;
			turn[1] = hover ? (x < 0 ? -1 : 1) : -(turn[1] || -1);
		}
		// If a tap starts the next turn early, let the old sparks finish
		// dispersing rather than resetting their positions in one frame.
		turn[3] = turn[0] < 1 && turn[3] > 1 ? turn[3] + dt * 3 : turn[0];

		gl.disable(gl.BLEND);
		book.draw();
		gl.uniform1i(sky, 1);
		gl.drawArrays(gl.TRIANGLES, 0, 3);

		gl.enable(gl.DEPTH_TEST);
		gl.clear(gl.DEPTH_BUFFER_BIT);
		paper.draw();
		gl.drawArraysInstanced(gl.TRIANGLES, 0, 32 * 10 * 6, 10);
		gl.disable(gl.DEPTH_TEST);

		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE);
		dust.draw();
		const reveal = turn[3] > 1.12 && turn[3] < 2.92;
		gl.drawArrays(gl.POINTS, 0, reveal ? 14400 : 1600);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.useProgram(book.program);
		gl.uniform1i(sky, 0);
		gl.drawArrays(gl.TRIANGLES, 0, 100 * 52 * 6);
	};
}

export function animateBook(book: HTMLElement) {
	const image = book.querySelector('img')!;
	const canvas = book.querySelector('canvas')!;
	const still = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active), print');
	let gl: WebGL2RenderingContext | null = null;
	let paint: ReturnType<typeof renderBook> | undefined;
	let visible = false, frame = 0, last = 0;
	let x = 0, y = 0, hover = false, gust = 0, linger = 0;

	function resize() {
		if (!gl || !canvas.clientWidth) return;
		// Keep the original aspect ratio and cap the buffer at painting resolution.
		const unit = Math.min(512, Math.max(256, Math.round(canvas.clientWidth * Math.max(1.5, devicePixelRatio) / 3)));
		if (canvas.width === 3 * unit) return;
		canvas.width = 3 * unit;
		canvas.height = 2 * unit;
		gl.viewport(0, 0, canvas.width, canvas.height);
	}

	function tick(now: number) {
		const dt = last ? Math.min((now - last) / 1000, .05) : 0;
		last = now;
		paint!(dt, x, y, hover, gust);
		gust = 0;
		if (!book.hasAttribute('data-live')) book.setAttribute('data-live', '');
		frame = requestAnimationFrame(tick);
	}

	function sync() {
		if (!visible || document.hidden || still.matches) {
			cancelAnimationFrame(frame);
			frame = last = 0;
			if (still.matches) book.removeAttribute('data-live');
			return;
		}
		if (frame || !image.complete || !image.naturalWidth) return;
		if (!paint) {
			gl = canvas.getContext('webgl2', {alpha: false, antialias: true, powerPreference: 'low-power'});
			if (!gl || gl.isContextLost()) return;
			resize();
			try {
				paint = renderBook(gl, image);
			} catch (error) {
				console.warn('Book animation unavailable', error);
				return;
			}
		}
		frame = requestAnimationFrame(tick);
	}

	function point(event: PointerEvent) {
		if (!frame || !event.isPrimary) return;
		clearTimeout(linger);
		const rect = canvas.getBoundingClientRect();
		x = 2 * (event.clientX - rect.left) / rect.width - 1;
		y = 2 * (event.clientY - rect.top) / rect.height - 1;
		hover = Math.abs(x) < 1 && Math.abs(y) < 1;
		if (!hover) leave();
		else if (event.type === 'pointerdown' && event.button === 0) gust = 1;
	}
	function leave() {
		x = y = 0;
		hover = false;
	}
	book.addEventListener('pointermove', point);
	book.addEventListener('pointerdown', point);
	book.addEventListener('pointerleave', event => {
		if (event.pointerType === 'touch') linger = window.setTimeout(leave, 560);
		else leave();
	});
	book.addEventListener('pointercancel', leave);
	canvas.addEventListener('webglcontextlost', event => {
		event.preventDefault();
		cancelAnimationFrame(frame);
		frame = last = 0;
		paint = undefined;
		book.removeAttribute('data-live');
	});
	canvas.addEventListener('webglcontextrestored', sync);
	image.addEventListener('load', sync);
	document.addEventListener('visibilitychange', sync);
	still.addEventListener('change', sync);
	new ResizeObserver(resize).observe(canvas);
	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		sync();
	}).observe(book);
}
