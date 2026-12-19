import {clamp, distribute, halo, type Space, type Spot} from './stackLayout';
import {stackDust} from './stackDust';
import {initPlans} from './stackPlan';
import {hasKeyboardFocus} from './keyboardFocus';

export function startStack(root: HTMLElement) {
	if (matchMedia('(forced-colors: active)').matches) return;
	const field = root.querySelector<HTMLElement>('.field')!;
	const core = field.querySelector<HTMLElement>('.stack-core')!;
	const title = field.querySelector<HTMLButtonElement>('.stack-burst')!;
	const dust = stackDust(field.querySelector('canvas')!);
	const reading = core.querySelector<HTMLElement>('.stack-reading')!;
	const tip = reading.textContent!.trim();
	const info = root.querySelector<HTMLDialogElement>('.stack-info')!;
	const related = info.querySelectorAll<HTMLButtonElement>('.info-peers button');
	const controls = root.querySelector<HTMLElement>('.directions')!;
	const filters = Array.from(controls.querySelectorAll('button'));
	const reduced = matchMedia('(prefers-reduced-motion: reduce)');
	const tools = Array.from(field.querySelectorAll<HTMLButtonElement>('.tool'), (el, i) => ({
		el, name: el.dataset.name!, group: el.parentElement!.dataset.group!,
		peers: el.dataset.peers!.split('|'), phase: i * 2.4,
		home: {x: 0, y: 0, size: 0}, x: 0, y: 0, vx: 0, vy: 0,
		size: 0, labelSize: 0, angle: 0, away: false, priority: 0,
	}));
	type Tool = typeof tools[number];
	const byName = new Map(tools.map(item => [item.name, item]));
	const byElement = new Map(tools.map(item => [item.el, item]));
	let space: Space;
	let positions: Spot[];
	let filter = filters[0];
	let active: Tool | undefined;
	let peers: Tool[] = [];
	let pointer: {x: number; y: number} | null = null;
	let grab: {tool: Tool; id: number; x: number; y: number; moved: boolean} | null = null;
	let dragged = false;
	let frame = 0, last = 0, time = 0, kick = 0, tiltX = 0, tiltY = 0;
	let hover: {target?: Tool; timer: number} | undefined;
	let dodge = 0, dodgeSide = 1;
	let visible = false;
	const plan = initPlans(root, () => {
		grab = pointer = null;
		clearSelection();
		tiltX = tiltY = dodge = kick = 0;
		title.disabled = plan.active || reduced.matches;
		if (!plan.active) layout();
		else arrange();
		sync();
	});

	function describe() {
		root.toggleAttribute('data-inspecting', !!active);
		root.style.setProperty('--glow', active?.el.style.getPropertyValue('--brand') || 'var(--accent)');
		const previous = reading.lastElementChild as HTMLElement;
		const next = document.createElement('p');
		next.className = active || filter.dataset.summary ? 'stack-selection' : 'stack-tip';
		if (active) {
			const name = document.createElement('strong');
			name.textContent = active.name;
			const hint = document.createElement('small');
			hint.textContent = reading.dataset.action!;
			name.append(hint);
			name.style.color = active.el.style.getPropertyValue('--brand');
			next.append(name, document.createTextNode(active.peers.join(' · ')));
		} else {
			next.textContent = filter.dataset.summary || tip;
		}
		if (previous.textContent === next.textContent) return;
		reading.replaceChildren(next);
		if (reduced.matches || plan.active) return;

		// Occupy the same grid cell throughout. Rapid switches retire the older
		// caption without queuing any timeouts or changing the field geometry.
		previous.setAttribute('aria-hidden', 'true');
		reading.prepend(previous);
		previous.animate([{opacity: 0, transform: 'translateY(-.45rem)'}],
			{duration: 180, easing: 'ease-in', fill: 'forwards'}).onfinish = () => previous.remove();
		next.animate([{opacity: 0, transform: 'translateY(.5rem)'}, {opacity: 1, transform: 'none'}],
			{duration: 280, delay: 100, fill: 'backwards', easing: 'ease-out'});
	}

	function showInfo(tool: Tool) {
		const heading = info.querySelector<HTMLElement>('.info-heading')!;
		function mark(container: HTMLElement, item: Tool) {
			container.style.setProperty('--brand', item.el.style.getPropertyValue('--brand'));
			container.querySelector('use')!.setAttribute('href', '#' + item.el.querySelector('g[id]')!.id);
		}
		mark(heading, tool);
		info.style.setProperty('--tint', tool.el.style.getPropertyValue('--brand'));
		heading.querySelector('small')!.textContent = tool.el.parentElement!.dataset.title!;
		heading.querySelector('h3')!.textContent = tool.name;
		info.querySelector('p')!.textContent = tool.el.dataset.example!;
		related.forEach((button, i) => {
			const peer = byName.get(tool.peers[i])!;
			mark(button, peer);
			button.value = peer.name;
			button.querySelector('span')!.textContent = peer.name;
		});
		if (!info.open) {
			clearSelection();
			info.showModal();
			sync();
		} else if (!reduced.matches) {
			info.querySelector('.info-main')!.animate(
				[{opacity: 0, transform: 'translateY(.5rem)'}, {opacity: 1, transform: 'none'}],
				{duration: 250, easing: 'ease-out'});
		}
	}
	related.forEach(button => button.addEventListener('click', () => showInfo(byName.get(button.value)!)));
	info.querySelector('.info-close')!.addEventListener('click', () => info.close());
	info.addEventListener('click', event => { if (event.target === info) info.close(); });
	info.addEventListener('close', sync);

	function select(tool?: Tool) {
		if (active === tool) return;
		active = tool;
		if (tool) tool.vx = tool.vy = 0;
		peers = tool ? tool.peers.map(name => byName.get(name)!) : [];
		for (const item of tools) {
			// A dimmed mark yields to the cluster instead of pushing it into the title.
			item.priority = item === tool ? 2 : peers.includes(item) ? 1 : 0;
			item.el.toggleAttribute('data-hot', item === tool);
			item.el.toggleAttribute('data-peer', item.priority === 1);
		}
		describe();
		if (reduced.matches) paint(0);
	}

	function cancelHover() {
		if (hover) window.clearTimeout(hover.timer);
		hover = undefined;
	}

	function clearSelection() {
		cancelHover();
		select();
	}

	function layout() {
		const width = field.clientWidth, height = field.clientHeight;
		if (!width || !height) return;
		const first = !space;
		space = {width, height, titleWidth: Math.max(title.offsetWidth, core.offsetWidth) + 18, titleHeight: core.offsetHeight};
		dust.resize(width, height);
		positions = distribute(tools.map(t => t.name), space);
		arrange(first);
	}

	// Filters only change the destinations. Keep the field and the dust intact.
	function arrange(first = false) {
		const {width, height} = space;
		const slots = plan.active ? plan.measure() : null;
		const group = filter.dataset.filter;
		const matches = tools.filter(tool => tool.group === group);
		const ring = halo(matches.length, space);
		const tabStop = matches[0] ?? tools[0];
		tools.forEach((tool, i) => {
			const rank = matches.indexOf(tool);
			const home = {...positions[i]};
			const slot = slots?.get(tool.name);
			tool.away = slots ? !slot : !!group && rank === -1;
			if (tool.away) {
				const dx = home.x - width / 2, dy = home.y - height / 2;
				const scale = .47 / Math.max(Math.abs(dx) / width, Math.abs(dy) / height, .01);
				home.x += dx * (scale - 1) * .78;
				home.y += dy * (scale - 1) * .78;
				home.size *= .49;
			}
			tool.home = slot ?? (slots || rank < 0 ? home : ring[rank]);
			tool.el.toggleAttribute('data-slot-tool', !!slot);
			tool.el.disabled = !!slots || tool.away;
			tool.el.tabIndex = !slots && tool === tabStop ? 0 : -1;
			// The spring preserves the logo's current diameter when its CSS width
			// changes. Keep the outgoing label at its old scale while it fades.
			if (!slots && rank >= 0) tool.labelSize = tool.home.size;
			if (tool.labelSize) tool.el.style.setProperty('--label-scale', String(tool.home.size / tool.labelSize));
			tool.el.style.width = tool.home.size.toFixed(2) + 'px';
			tool.el.style.setProperty('--depth', String(clamp(home.size / (width < 640 ? 40 : 80), .18, 1)));
			if (first || reduced.matches || slots) {
				tool.x = tool.home.x; tool.y = tool.home.y;
				tool.size = tool.home.size; tool.vx = tool.vy = tool.angle = 0;
			}
		});
		paint(0);
	}

	function choose(button: HTMLButtonElement) {
		plan.close();
		grab = pointer = null;
		filter = button;
		clearSelection();
		for (const el of filters) el.setAttribute('aria-pressed', String(el === filter));
		root.toggleAttribute('data-filtered', !!filter.dataset.filter);
		describe();
		arrange();
	}

	// Springs have different rest lengths and damping while drifting, clustered and held.
	function step(dt: number) {
		time += dt;
		const {width: w, height: h, titleWidth, titleHeight} = space;
		const unit = Math.min(1.3, w / 1000 + .22);
		const filtered = !!filter.dataset.filter;
		const drift = (filtered ? 5 : 12) * unit;
		const mouseX = pointer ? pointer.x / w * 2 - 1 : 0;
		const mouseY = pointer ? pointer.y / h * 2 - 1 : 0;
		tiltX += (mouseX - tiltX) * dt * 6;
		tiltY += (mouseY - tiltY) * dt * 6;
		kick *= Math.exp(-5 * dt);
		const distance = grab && pointer
			? Math.max(Math.abs(pointer.x - w / 2) / (titleWidth / 2 + 120 * unit),
				Math.abs(pointer.y - h / 2) / (titleHeight / 2 + 130 * unit)) : 2;
		dodge += (clamp(2 - 1.65 * distance, 0, 1) - dodge) * dt * 13;
		for (const t of tools) {
			const {home, phase} = t;
			const peer = peers.indexOf(t);
			const held = active === t;
			const depth = clamp(home.size / (65 * unit), .25, 1.2);
			let x = home.x + drift * (Math.cos(time * .57 + phase) + depth * tiltX * 1.6);
			let y = home.y + drift * (Math.sin(time * .68 + phase * 3) + depth * tiltY);
			let spring = 22, damping = 7;
			let size = home.size;
			if (held) {
				size = Math.min(w * .17, Math.max(home.size * 1.32, 83 * unit));
				if (grab && pointer) {
					x = pointer.x; y = pointer.y;
					spring = 2000; damping = 65;
				} else {
					x = t.x; y = t.y; damping = 28;
				}
			} else if (peer >= 0 && active) {
				// Turn the cluster inwards near an edge, keeping all companions in reach.
				const radius = Math.max(active.size * .75 + 38 * unit, 108 * unit);
				const edge = Math.min(active.x, w - active.x, active.y, h - active.y) < radius;
				const angle = edge
					? Math.atan2(h / 2 - active.y, w / 2 - active.x) + (peer - 1.5) * .83
					: Math.PI / 2 * peer + .42 + (active.el.dataset.effect === 'wheel' ? time * .74 : Math.sin(time) * .15);
				x = active.x + Math.cos(angle) * radius;
				y = active.y + Math.sin(angle) * radius;
				size = Math.max(home.size * .86, 45 * unit);
				spring = 56; damping = 13;
			} else if (pointer && !t.away) {
				const dx = t.x - pointer.x, dy = t.y - pointer.y;
				const d = Math.max(1, Math.hypot(dx, dy));
				const push = Math.max(0, 1 - d / (145 * unit)) ** 2 * (d < t.size / 2 + 10 ? 0 : 56 * unit);
				x += dx / d * push; y += dy / d * push;
			}
			// Reserve the title at rest, but let tools cross it on their way to new slots.
			if (!held && (!t.away || peer >= 0) && !grab) {
				const pad = size * .56 + 8;
				const dx = x - w / 2, dy = y - h / 2;
				const overX = titleWidth / 2 + pad - Math.abs(dx);
				const overY = titleHeight / 2 + pad - Math.abs(dy);
				if (overX > 0 && overY > 0) {
					if (overX < overY) x += Math.sign(dx) * overX;
					else y += Math.sign(dy) * overY;
				}
			}
			t.size += (size - t.size) * dt * 10;
			t.vx += ((x - t.x) * spring - damping * t.vx) * dt;
			t.vy += ((y - t.y) * spring - damping * t.vy) * dt;
			t.x += t.vx * dt; t.y += t.vy * dt;
			const lean = held || (filtered && !t.away) ? 0 : Math.sin(phase + time * .43) * (t.away ? 21 : 8);
			t.angle += (lean + clamp(t.vx * .035, -27, 27) - t.angle) * dt * 9;
		}

		// Separate touching silhouettes. A grabbed tool transfers its momentum to its neighbours.
		for (let i = 0; i < tools.length; i++) {
			const a = tools[i];
			if (a.away && !a.priority) continue;
			for (let j = i + 1; j < tools.length; j++) {
				const b = tools[j];
				if (b.away && !b.priority) continue;
				const dx = a.x - b.x, dy = a.y - b.y;
				const gap = (a.size + b.size) * .57 + 6 * unit;
				if (dx * dx + dy * dy >= gap * gap) continue;
				const d = Math.max(.01, Math.sqrt(dx * dx + dy * dy));
				const force = (gap - d) / d * .52;
				if (a.priority <= b.priority) { a.x += dx * force; a.y += dy * force; }
				if (b.priority <= a.priority) { b.x -= dx * force; b.y -= dy * force; }
			}
		}
		for (const t of tools) {
			const pad = t.size * .54 + 4;
			if (t.x < pad || t.x > w - pad) t.vx *= -.44;
			if (t.y < pad || t.y > h - pad) t.vy *= -.44;
			t.x = clamp(t.x, pad, w - pad);
			t.y = clamp(t.y, pad, h - pad);
		}
	}

	function paint(dt: number) {
		for (let left = dt; left > 0; left -= 1 / 90) step(Math.min(left, 1 / 90));
		dust.paint(time, dt, tiltX, tiltY, grab?.tool);
		for (const t of tools) {
			const scale = t.size / t.home.size;
			t.el.style.transform = 'translate3d(' + t.x.toFixed(2) + 'px,' + t.y.toFixed(2) + 'px,0) translate(-50%,-50%) rotate(' + t.angle.toFixed(1) + 'deg) scale(' + scale.toFixed(3) + ')';
		}
		const moving = Math.abs(tiltX) + Math.abs(tiltY) + kick > .005;
		core.style.transform = dodge > .001 ? 'translateY(' + (dodgeSide * dodge * space.height * .34) + 'px) scale(' + (1 - dodge * .35) + ')' : '';
		title.style.transform = moving ? 'perspective(1000px) rotateY(' + (tiltX * 8).toFixed(2) + 'deg) rotateX(' + (-tiltY * 10).toFixed(2) + 'deg) scale(' + (1 + kick * .12).toFixed(3) + ')' : '';
		title.style.setProperty('--shine', (50 + tiltX * 55).toFixed(1) + '%');
	}

	function tick(now: number) {
		paint(last ? Math.min((now - last) / 1000, .05) : 0);
		last = now;
		frame = requestAnimationFrame(tick);
	}

	function sync() {
		cancelAnimationFrame(frame);
		last = 0;
		const run = visible && !document.hidden && !reduced.matches && !info.open;
		root.toggleAttribute('data-moving', run);
		if (run && !plan.active) frame = requestAnimationFrame(tick);
		else cancelHover();
	}

	function scatter() {
		clearSelection();
		kick = 1;
		dust.burst();
		for (const t of tools) {
			const dx = t.x - space.width / 2, dy = t.y - space.height / 2;
			const push = Math.min(1850, space.width * 1.85) / Math.max(Math.hypot(dx, dy), 1);
			t.vx += dx * push; t.vy += dy * push;
		}
	}

	function point(event: PointerEvent) {
		const rect = field.getBoundingClientRect();
		return {x: event.clientX - rect.left, y: event.clientY - rect.top};
	}
	field.addEventListener('pointermove', event => {
		if (plan.active) return;
		if (grab && grab.id !== event.pointerId) return;
		if (!grab && event.pointerType === 'touch') return;
		pointer = point(event);
		if (grab) {
			if (Math.hypot(pointer.x - grab.x, pointer.y - grab.y) > 5) grab.moved = true;
			return;
		}
		const target = byElement.get(event.target as HTMLButtonElement);
		// Moving inside a mark shouldn't postpone its activation indefinitely.
		if (hover && hover.target === target) return;
		cancelHover();
		if (target === active) return;
		// Ignore quick flyovers, but leave enough time to reach a companion.
		const timer = window.setTimeout(() => {
			hover = undefined;
			select(target);
		}, target ? 55 : 240);
		hover = {target, timer};
	});
	field.addEventListener('pointerleave', () => {
		cancelHover();
		if (!grab) { pointer = null; select(); }
	});
	field.addEventListener('pointerdown', event => {
		if (plan.active || grab || event.button !== 0) return;
		const tool = byElement.get(event.target as HTMLButtonElement);
		if (!tool) { clearSelection(); return; }
		cancelHover();
		pointer = point(event);
		dodgeSide = tool.y > space.height / 2 ? -1 : 1;
		dragged = false;
		grab = {tool, id: event.pointerId, ...pointer, moved: false};
		tool.el.setPointerCapture(event.pointerId);
		select(tool);
	});
	function release(event: PointerEvent) {
		if (!grab || grab.id !== event.pointerId) return;
		// Wait for the native click. Opening on pointerup would send WebKit's
		// subsequent tap to whatever is underneath the finger in the dialog.
		dragged = grab.moved || event.type !== 'pointerup';
		grab = pointer = null;
		if (dragged) clearSelection();
	}
	field.addEventListener('pointerup', release);
	field.addEventListener('pointercancel', release);
	field.addEventListener('lostpointercapture', release);
	for (const tool of tools) {
		tool.el.addEventListener('focus', () => {
			if (hasKeyboardFocus(tool.el)) {
				cancelHover();
				select(tool);
			}
		});
		tool.el.addEventListener('blur', () => { if (!grab) select(); });
		tool.el.addEventListener('click', event => {
			if (event.detail === 0 || !dragged) showInfo(tool);
		});
		tool.el.addEventListener('keydown', event => {
			const delta = {ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1}[event.key];
			if (!delta) return;
			event.preventDefault();
			const list = tools.filter(item => !item.away);
			const next = list[(list.indexOf(tool) + delta + list.length) % list.length].el;
			for (const item of list) item.el.tabIndex = item.el === next ? 0 : -1;
			next.focus({preventScroll: true});
		});
	}
	root.addEventListener('keydown', event => {
		if (event.key !== 'Escape' || info.open) return;
		if (!plan.active) clearSelection();
		else if (!plan.dismiss(true)) plan.close(true);
	});
	title.addEventListener('click', scatter);
	for (const button of filters) button.addEventListener('click', () => choose(button));
	function openLink() {
		const target = filters.find(f => f.id && '#' + f.id === location.hash);
		if (!target) return;
		choose(target);
		root.scrollIntoView({behavior: 'instant', block: 'center'});
	}
	window.addEventListener('hashchange', openLink);
	root.dataset.live = '';
	controls.hidden = false;
	title.disabled = reduced.matches;
	layout();
	openLink();
	new ResizeObserver(layout).observe(field);
	new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(field);
	document.addEventListener('visibilitychange', sync);
	reduced.addEventListener('change', () => {
		title.disabled = plan.active || reduced.matches;
		tiltX = tiltY = kick = dodge = 0;
		for (const t of tools) t.angle = 0;
		layout();
		sync();
	});
}
