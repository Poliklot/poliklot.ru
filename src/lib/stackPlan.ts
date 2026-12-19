import {network, type Plan, type Stage} from '../data/stackPlans';
import {clamp, planLayout, type Spot} from './stackLayout';
import {setWorld} from './stackWorld';
import {hasKeyboardFocus} from './keyboardFocus';

type Point = {x: number; y: number};
const ns = 'http://www.w3.org/2000/svg';

// The register bus, editorial feedback loops and city routes have different geometry.
function wire(kind: Plan['kind'], a: Point, b: Point, vertical: boolean) {
	const dx = b.x - a.x, dy = b.y - a.y;
	const start = 'M' + a.x + ' ' + a.y;
	const end = ' ' + b.x + ' ' + b.y;
	if (kind === 'editor') {
		const bend = Math.min(.24, 70 / Math.hypot(dx, dy)) * (vertical ? -1 : 1);
		const x = a.x + dx / 2 - dy * bend, y = a.y + dy / 2 + dx * bend;
		return start + ' Q' + x + ' ' + y + end;
	}
	if (kind === 'delivery') {
		const mid = vertical ? [a.x + dx * .8, a.y + dy * .4] : [a.x + dx * .4, a.y + dy * .8];
		return start + ' L' + mid.join(' ') + end;
	}
	const p = vertical ? [a.x, a.y + dy * .38, b.x, a.y + dy * .62] : [a.x + dx * .38, a.y, a.x + dx * .62, b.y];
	return start + ' L' + p.join(' ') + end;
}

export function initPlans(root: HTMLElement, change: () => void) {
	const panel = root.querySelector<HTMLElement>('.plan')!;
	const plans: Plan[] = JSON.parse(panel.dataset.plans!);
	const choices = Array.from(root.querySelectorAll<HTMLButtonElement>('.plan-choices button'));
	const scales = Array.from(panel.querySelectorAll<HTMLButtonElement>('.plan-scale button'));
	const heading = panel.querySelector('h3')!;
	const count = panel.querySelector<HTMLElement>('.plan-count')!;
	const ru = document.documentElement.lang === 'ru';
	const plurals = new Intl.PluralRules(document.documentElement.lang);
	const nodes = panel.querySelector<HTMLElement>('.plan-nodes')!;
	const wires = panel.querySelector<SVGSVGElement>('.plan-wires')!;
	const world = panel.querySelector<HTMLElement>('.plan-world')!;
	const detail = root.querySelector<HTMLElement>('.plan-detail')!;
	const field = root.querySelector<HTMLElement>('.field')!;
	const reduced = matchMedia('(prefers-reduced-motion: reduce)');
	const marks = new Map(Array.from(root.querySelectorAll<HTMLElement>('.tool'), el => [el.dataset.name!, el]));
	const buttons = new Map<string, HTMLButtonElement>();
	let project = -1;
	let scale = 0;
	let open: string | undefined;
	let lit: string | undefined;
	let links: [string, string][] = [];

	function light(id?: string) {
		if (lit === id) return;
		const stages = plans[project].stages;
		for (const name of lit ? stages[lit].tools : []) marks.get(name)!.removeAttribute('data-hot');
		for (const name of id ? stages[id].tools : []) marks.get(name)!.setAttribute('data-hot', '');
		lit = id;
		for (const [key, button] of buttons) button.toggleAttribute('data-selected', key === id);
		wires.toggleAttribute('data-focused', !!id);
		for (const line of wires.querySelectorAll('g')) {
			line.classList.toggle('related', !!id && (line.dataset.from === id || line.dataset.to === id));
		}
	}

	function positionDetail() {
		if (!open) return;
		const anchor = buttons.get(open)!;
		const rect = anchor.getBoundingClientRect();
		const box = field.getBoundingClientRect();
		const x = rect.left - box.left + rect.width / 2;
		const y = rect.top - box.top;
		const w = detail.offsetWidth, h = detail.offsetHeight;
		const narrow = matchMedia('(max-width: 48rem)').matches;
		const left = narrow ? x - w / 2 : x < box.width / 2 ? rect.right - box.left + 18 : rect.left - box.left - w - 18;
		const top = narrow ? (y < box.height / 2 ? y + rect.height + 54 : y - h - 15) : y + (rect.height - h) / 2;
		detail.style.left = clamp(left, 10, box.width - w - 10) + 'px';
		detail.style.top = clamp(top, 10, box.height - h - 10) + 'px';
	}

	function dismiss(focus = false) {
		if (!open) return false;
		const button = buttons.get(open)!;
		button.setAttribute('aria-expanded', 'false');
		button.removeAttribute('aria-describedby');
		detail.hidden = true;
		open = undefined;
		light();
		if (focus) button.focus({preventScroll: true});
		return true;
	}

	function explain(id: string) {
		const same = open === id;
		dismiss();
		if (same) return;
		open = id;
		const stage = plans[project].stages[id];
		detail.querySelector('strong')!.textContent = scale === 0 ? stage.skill : stage.tools.join(' + ');
		detail.querySelector('p')!.textContent = stage.detail;
		detail.hidden = false;
		buttons.get(id)!.setAttribute('aria-expanded', 'true');
		buttons.get(id)!.setAttribute('aria-describedby', detail.id);
		light(id);
		positionDetail();
	}
	detail.querySelector('button')!.addEventListener('click', () => dismiss(true));
	document.addEventListener('pointerdown', event => {
		if (open && event.target instanceof Element && !event.target.closest('.plan-node, .plan-detail')) dismiss();
	});
	root.addEventListener('focusin', event => {
		if (open && event.target !== buttons.get(open) && !detail.contains(event.target as Node)) dismiss();
	});

	function add(id: string, stage: Stage, order: number) {
		const button = document.createElement('button');
		button.type = 'button';
		button.className = 'plan-node';
		button.dataset.id = id;
		button.toggleAttribute('data-hub', plans[project].hub === id);
		button.setAttribute('aria-expanded', 'false');
		button.setAttribute('aria-controls', detail.id);
		button.setAttribute('aria-label', stage.title + ', ' + stage.tools.join(', '));
		button.setAttribute('aria-description', stage.skill);
		button.style.setProperty('--arrival', (.08 * order).toFixed(2) + 's');
		const dial = document.createElement('span');
		dial.className = 'plan-dial';
		for (const tool of stage.tools) {
			const slot = document.createElement('i');
			slot.dataset.slot = tool;
			dial.append(slot);
		}
		const label = document.createElement('b');
		label.textContent = stage.title;
		const names = document.createElement('small');
		names.textContent = stage.tools.join(' + ');
		label.append(names);
		button.append(dial, label);
		button.addEventListener('pointerenter', event => {
			if (!open && event.pointerType === 'mouse') light(id);
		});
		button.addEventListener('pointerleave', () => light(open));
		button.addEventListener('focus', () => { if (hasKeyboardFocus(button)) light(id); });
		button.addEventListener('blur', () => light(open));
		button.addEventListener('click', () => explain(id));
		button.addEventListener('transitionend', () => { if (open === id) positionDetail(); });
		buttons.set(id, button);
		nodes.append(button);
	}

	function reset() {
		if (project < 0) return;
		dismiss();
		light();
		buttons.clear();
		nodes.replaceChildren();
		wires.replaceChildren();
	}

	function show(index: number, level: number) {
		const entering = panel.hidden;
		const switching = index !== project;
		if (switching) reset();
		else { dismiss(); light(); }
		project = index;
		scale = level;
		const plan = plans[index];
		const graph = network(plan.scopes[level]);
		links = graph.links;
		panel.hidden = false;
		root.dataset.plan = plan.kind;
		panel.dataset.level = String(level);
		choices.forEach((choice, i) => choice.setAttribute('aria-pressed', String(i === index)));
		scales.forEach((button, i) => {
			button.textContent = plan.scopes[i].name;
			button.setAttribute('aria-pressed', String(i === level));
		});
		heading.textContent = plan.title;
		const parts = ru ? ({one:'узел', few:'узла', many:'узлов'} as Record<string, string>)[plurals.select(graph.ids.size)] : 'nodes';
		const paths = ru ? ({one:'связь', few:'связи', many:'связей'} as Record<string, string>)[plurals.select(links.length)] : 'links';
		count.textContent = graph.ids.size + ' ' + parts + '   /   ' + links.length + ' ' + paths;

		panel.setAttribute('aria-description', plan.scopes[level].summary);
		setWorld(world, plan.kind, level, reduced.matches, plan.scopes[level].tills);
		for (const [id, button] of buttons) {
			if (graph.ids.has(id)) continue;
			button.remove();
			buttons.delete(id);
		}
		let order = 0;
		for (const id of graph.ids) {
			if (!buttons.has(id)) add(id, plan.stages[id], order++ % 4);
		}
		change();
		if (entering) {
			const bounds = field.getBoundingClientRect();
			if (bounds.top < 70 || bounds.bottom > innerHeight + 20) {
				root.scrollIntoView({block:'start', behavior: reduced.matches ? 'instant' : 'smooth'});
			}
		}
	}

	function close(focus = false) {
		if (panel.hidden) return;
		const current = choices[project];
		current.setAttribute('aria-pressed', 'false');
		reset();
		project = -1;
		delete root.dataset.plan;
		panel.hidden = true;
		world.replaceChildren();
		if (focus) current.focus({preventScroll: true});
		change();
	}
	choices.forEach((button, i) => button.addEventListener('click', () => {
		if (project === i) close();
		else show(i, 0);
	}));
	scales.forEach((button, i) => button.addEventListener('click', () => {
		if (scale !== i) show(project, i);
	}));
	panel.querySelector('.plan-back')!.addEventListener('click', () => close(true));

	// Resize and scope changes are the only times the geometry has to be read.
	function measure() {
		const slots = new Map<string, Spot>();
		const origin = field.getBoundingClientRect();
		const box = wires.getBoundingClientRect();
		const plan = plans[project];
		const vertical = matchMedia('(max-width: 48rem)').matches;
		const centers = planLayout(plan, [...buttons.keys()], vertical, box.width, box.height);
		// Read untransformed slot offsets so a resize mid-flight cannot strand a logo.
		for (const [id, button] of buttons) {
			const {x, y} = centers.get(id)!;
			const dial = button.querySelector<HTMLElement>('.plan-dial')!;
			for (const slot of button.querySelectorAll<HTMLElement>('[data-slot]')) {
				slots.set(slot.dataset.slot!, {
					x: box.left - origin.left + x + slot.offsetLeft + (slot.offsetWidth - dial.clientWidth) / 2,
					y: box.top - origin.top + y + slot.offsetTop + (slot.offsetHeight - dial.clientHeight) / 2,
					size: slot.offsetWidth,
				});
			}
		}
		for (const [id, button] of buttons) {
			const {x, y} = centers.get(id)!;
			button.style.transform = 'translate(' + x + 'px,' + y + 'px)';
		}
		const old = new Map(Array.from(wires.querySelectorAll('g'), group => [group.dataset.key, group]));
		for (const [index, [a, b]] of links.entries()) {
			const key = a + '-' + b;
			let group = old.get(key);
			if (!group) {
				group = document.createElementNS(ns, 'g');
				group.dataset.key = key;
				group.dataset.from = a;
				group.dataset.to = b;
				const path = document.createElementNS(ns, 'path');
				path.setAttribute('pathLength', '100');
				const signal = path.cloneNode() as SVGPathElement;
				signal.setAttribute('class', 'plan-signal');
				signal.style.animationDelay = (-.29 * index) + 's';
				group.append(path, signal);
				wires.append(group);
			}
			old.delete(key);
			const path = wire(plan.kind, centers.get(a)!, centers.get(b)!, vertical);
			for (const line of group.children) line.setAttribute('d', path);
		}
		for (const group of old.values()) group.remove();
		positionDetail();
		return slots;
	}
	return {measure, dismiss, close, get active() { return !panel.hidden; }};
}
