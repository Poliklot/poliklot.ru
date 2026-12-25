import {background, show, text, type Value} from './handoff-screenshots';
import {timewebPermissions, type TimewebPermission} from './timeweb-access';

const tabs = ['ftp', 'support', 'sites', 'db'] as const;
const switches = [
	['ftp', 44, 116], ['sites', 379, 116], ['support', 44, 176], ['db', 379, 176], ['cron', 379, 296],
] as const;

// Reuse the native tabs and off switches from the same example.
function fragment(x: number, y: number, width: number, height: number, fromX: number, fromY: number) {
	return `<svg x="${x}" y="${y}" width="${width}" height="${height}" overflow="hidden"><use href="#screen" x="-${fromX}" y="-${fromY}"/></svg>`;
}

export function personalizeTimeweb(suffix: string, permissions: TimewebPermission[]) {
	const login = 'site123_' + suffix;
	const enabled = (key: TimewebPermission) => permissions.includes(key);
	const selectedTabs = tabs.filter(enabled);

	async function shot(id: string) {
		const figure = document.querySelector<HTMLElement>('#' + id + ' figure')!;
		const image = figure.querySelector('img')!;
		let alt = image.alt.replace('site123_dev', login);
		const values: Value[] = [];
		let overlay = '';
		if (id === 'credentials' || id === 'create') {
			// The prefix belongs to the owner. Never copy the fictional full login.
			values.push({value: suffix, box: [158, 63, 506, 34]});
			overlay += '<rect x="163" y="67" width="480" height="25" fill="white"/>' + text(login, 167, 85, 460, 15, '#222');
		}
		if (id === 'result') {
			overlay += '<rect x="116" y="424" width="160" height="30" fill="#f1f7f9"/>' + text(login, 120, 445, 155, 15, '#19354b');
			for (const [key, x] of [['ftp', 280], ['support', 312], ['sites', 408], ['db', 440], ['cron', 504]] as const) {
				if (!enabled(key)) overlay += `<rect x="${x}" y="430" width="16" height="18" fill="#f1f7f9" opacity=".7"/>`;
			}
		}
		if (id === 'rights' || id === 'create') {
			const offset = id === 'create' ? 276 : 0;
			let number = 0;
			switches.forEach(([key, x, y], i) => {
				const arrow = figure.querySelector(`[data-arrow="${i + 1}"]`);
				if (enabled(key)) {
					if (id === 'rights') arrow!.querySelector('text')!.textContent = String(++number);
					return;
				}
				if (id === 'rights') arrow!.remove();
				const sourceY = (y === 116 ? 236 : 296) + offset;
				overlay += fragment(x - 2, y + offset - 2, 80, 25, 42, sourceY - 2);
			});
			alt += ' Включены ' + switches.filter(([key]) => enabled(key)).map(([key]) => timewebPermissions[key]).join(', ') + '.';
		}
		if (selectedTabs.length !== tabs.length && id !== 'credentials' && id !== 'result') {
			const y = id === 'create' ? 329 : 53;
			overlay += `<rect x="76" y="${y}" width="253" height="31" fill="#f7fafc"/><path d="M76 ${y + 31.5}h253" stroke="#e8f0f3"/>`;
			selectedTabs.forEach((key, index) => {
				const shift = (index - tabs.indexOf(key)) * 63;
				overlay += fragment(78 + index * 63, y, 58, 32, 78 + tabs.indexOf(key) * 63, y);
				if (key === (id === 'logs' ? 'sites' : id)) {
					const arrow = figure.querySelector('[data-arrow="1"]')!;
					arrow.setAttribute('transform', `translate(${shift} 0) ` + arrow.getAttribute('transform'));
				}
			});
		}
		if (!overlay) return;
		// If a custom example fails to load, leave the exact written instructions in place.
		figure.style.visibility = 'hidden';
		try {
			const png = await background(image.src);
			show(figure, values, {png, overlay, alt});
			figure.style.removeProperty('visibility');
		} catch {
			figure.remove();
		}
	}

	const ids = ['credentials', 'rights', 'create', 'result'];
	if (enabled('logs')) ids.push('logs');
	if (enabled('support')) ids.push('support');
	return Promise.allSettled(ids.map(shot));
}
