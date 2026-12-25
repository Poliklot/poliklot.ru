import {background, show, tableRow, text, type Value} from './handoff-screenshots';
import {arrowShape, type Arrow} from './screenshot-arrow';
import {plans, sections, sectionKeys, type Plan, type TimewebUser} from './timeweb-access';

const maskedOwner = '•••••';
const displayLogin = (owner: string, user: TimewebUser) => (owner || maskedOwner) + '_' + user.suffix;

export function tariffArrows(plan: Plan, mobile: boolean): Arrow[] {
	const {group, column} = plans[plan];
	if (group === 'bitrix') {
		const x = mobile ? 0 : column * 313;
		const button = mobile ? 460 : plan === 'premium' ? 560 : 536;
		const right = x + (mobile ? 318 : 256);
		const label = plan === 'premium' ? 128 : 103;
		return [
			[x + (plan === 'eterno' ? 160 : 188), 48, x + label, 48],
			[right + 20, button - 67, right - 16, button + 10],
		];
	}
	const x = mobile ? 0 : 12 + column * 460;
	const y = mobile ? 0 : 54;
	return [
		[x + 218, y + 39, x + (plan === 'millennium' ? 152 : 114), y + 39],
		[x + 407, y + 169, x + 387, y + 272],
	];
}

const icons = {
	mail: '<path d="M1 4h18v13H1Z"/><path d="m2 5 8 6 8-6" fill="none" stroke="#fff" stroke-width="1.5"/>',
	finance: '<path d="M2 3h7v4h9v12H2zM10 3h8v3h-8z"/><path d="m2 3 10 5v11L2 15Z" stroke="white" fill="currentColor"/>',
	admin: '<path d="M3 19v-2c0-5 14-5 14 0v2zM5 5l5-3 5 3-2 2H7Z"/><circle cx="10" cy="9" r="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M10 15v4M5 17h2m6 0h2" stroke="white" stroke-width="1.4"/>',
	ftp: '<path d="M1 4h7l2 2h8v2L4 10l-2 7H1Z"/><path d="M4.6 10.7 19 8.6l-2 8.4H3Z"/>',
	support: '<path fill="none" stroke-width="1.5" stroke="currentColor" d="M16 11v6H2V3h8"/><path d="m8 10 7-7 2 2-7 7-3 1zm8-8 1.4-1.4 2 2L18 4Z"/>',
	domains: '<path d="M7 1h6v5H7zM1 13h5v5H1zm6.5 0h5v5h-5zm6.5 0h5v5h-5z"/><path d="M3.5 14V9H16.5v5M10 5v10" fill="none" stroke="currentColor" stroke-width="1.8"/>',
	sites: '<path d="M1 2h18v16H1Z"/><path fill="#f3f8fa" d="M3 7h14v9H3ZM3 4h2v1H3zm3 0h2v1H6z"/><circle cx="14" cy="13" r="3.8"/><circle cx="14" cy="13" r="1.5" fill="#ecf1f5"/>',
	db: '<g fill="none" stroke="currentColor" stroke-width="1.4"><ellipse cx="10" cy="4" rx="6.8" ry="3"/><path d="M3.2 4v12a6.8 3 0 0 0 13.6 0V4M3.2 8a6.8 3 0 0 0 13.6 0M3.2 12a6.8 3 0 0 0 13.6 0"/></g>',
} as const;

// The panel lists the two columns vertically in the tabs and in the user table.
export const tabOrder = ['ftp', 'support', 'mail', 'domains', 'sites', 'db', 'finance'] as const;
export type Tab = typeof tabOrder[number];
export type Setting = {label: string; on: boolean; resources?: string[]};

export function arrows(figure: HTMLElement, points: Arrow[]) {
	const svg = figure.querySelector<SVGSVGElement>('[data-shot-fields] > svg')!;
	const sample = svg.querySelector('g')!;
	svg.replaceChildren(...points.map((point, index) => {
		const group = sample.cloneNode(true) as SVGGElement;
		const {position, rotation, path} = arrowShape(point);
		group.dataset.arrow = String(index + 1);
		group.setAttribute('transform', position);
		group.querySelector('path')!.setAttribute('transform', rotation);
		group.querySelector('path')!.setAttribute('d', path);
		group.querySelector('text')!.textContent = String(index + 1);
		return group;
	}));
}

function rect(x: number, y: number, w: number, h: number, fill: string, r = 0, stroke = 'none') {
	return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
}

const styles = `<defs>
	<linearGradient id="glass" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#cfe5ec"/></linearGradient>
	<linearGradient id="blue" x2="0" y2="1"><stop stop-color="#69c8f1"/><stop offset="1" stop-color="#95e4ff"/></linearGradient>
	<linearGradient id="grey" x2="0" y2="1"><stop stop-color="#c5d5dc"/><stop offset="1" stop-color="#e6f0f3"/></linearGradient>
</defs>`;

function toggle(x: number, y: number, on: boolean) {
	return rect(x, y, 76, 21, on ? 'url(#blue)' : 'url(#grey)', 8) +
		rect(x + (on ? 53 : 0), y, 23, 21, 'url(#glass)', 8, '#b2d6e5') +
		`<text x="${x + (on ? 30 : 46)}" y="${y + 14}" text-anchor="middle" fill="#3b5174" font-size="10" font-weight="bold">${on ? 'ВКЛ' : 'ВЫКЛ'}</text>`;
}

function tabs(user: TimewebUser, y: number, current: Tab | 'admin' = 'admin') {
	const keys = ['admin' as const, ...tabOrder.filter(key => user.permissions.includes(key))];
	let markup = rect(14, y - 1, 532, 32, '#f7fafc') + rect(15, y + 31, 531, 1, '#e8f0f3');
	keys.forEach((key, index) => {
		const x = 15 + index * 63;
		const fill = key === current ? 'white' : '#dcf4ff';
		markup += rect(x, y, 58, 31, fill, 5, '#d4e7ef') + rect(x + .5, y + 24, 57, key === current ? 9 : 7, fill) +
			`<svg x="${x + 20}" y="${y + 7}" width="18" height="18" viewBox="0 0 20 20" fill="#7b90ad" color="#7b90ad">${icons[key]}</svg>`;
	});
	return {markup, center: 44 + keys.indexOf(current) * 63};
}

// Keep the original three-times-resolution backgrounds and replace only the variable controls.
async function useCapture(figure: HTMLElement, overlay: string, alt: string, values: Value[] = [], extraHeight = 0) {
	const image = figure.querySelector('img')!;
	figure.style.visibility = 'hidden';
	try {
		const png = await background(image.src);
		if (!figure.isConnected) return;
		show(figure, values, {png, overlay, alt, extraHeight});
		// In this table the controls are on the first row, not below the table.
		if (extraHeight) figure.querySelector('svg')!.viewBox.baseVal.y = 0;
		figure.style.removeProperty('visibility');
	} catch {
		figure.remove();
	}
}

export function accountScreen(owner: string) {
	const panel = document.querySelector<HTMLElement>('#users figure')!;
	const name = owner || maskedOwner;
	const overlay = rect(812, 21, 149, 28, '#17476b') + text(name, 956 - name.length * 9, 41, 138, 15, 'white');
	const header = useCapture(panel, overlay, panel.querySelector('img')!.alt);
	if (!owner) return header;
	const signIn = document.querySelector<HTMLElement>('#panel figure')!;
	const login = rect(31, 143, 310, 29, 'white') + text(owner, 36, 163, 300, 14, '#19354b');
	return Promise.all([
		useCapture(signIn, login, 'Вход в панель управления. Логин ' + owner, [{value: owner, box: [24, 136, 352, 44]}]),
		header,
	]);
}

export function formScreens(root: HTMLElement, user: TimewebUser, owner: string, hasSettings: boolean) {
	const login = displayLogin(owner, user);
	const credentials = root.querySelector<HTMLElement>('#credentials figure')!;
	const rights = root.querySelector<HTMLElement>('#rights figure')!;
	const create = root.querySelector<HTMLElement>('#create figure')!;
	const fields: Value[] = [{value: user.suffix, box: [158, 63, 506, 34]}];
	const points: Arrow[] = [[350, 37, 277, 67], [623, 103, 540, 147]];
	let overlay = rect(162, 66, 490, 28, 'white') + text(login, 167, 85, 480, 15, '#222');
	if (user.comment) {
		fields.push({value: user.comment, box: [158, 215, 506, 34]});
		points.push([614, 180, 548, 220]);
		overlay += text(user.comment, 167, 237, 490, 15, '#222');
	}
	arrows(credentials, points);
	const enabled = sectionKeys.filter(key => user.permissions.includes(key));
	const settings = styles + tabs(user, 53).markup + sectionKeys.map((key, i) =>
		toggle(44 + i % 2 * 335, 116 + Math.floor(i / 2) * 60, enabled.includes(key))).join('');
	const targets: Arrow[] = [
		[21, 152, 55, 134], [344, 154, 391, 131], [21, 211, 55, 193], [344, 211, 391, 191],
		[21, 272, 55, 254], [344, 272, 391, 251], [21, 331, 55, 313], [344, 331, 391, 311],
	];
	arrows(rights, enabled.map(key => targets[sectionKeys.indexOf(key)]));
	if (!hasSettings) arrows(create, [[300, 641, 184, 662]]);
	const alt = 'Включены разделы — ' + enabled.map(key => sections[key]).join(', ') + '.';
	const account = 'Новый пользователь ' + login + (user.comment ? ', ' + user.comment : '') + '. ';
	return Promise.all([
		useCapture(credentials, overlay, account + 'Справа от пароля — «Сгенерировать пароль».', fields),
		useCapture(rights, settings, alt),
		useCapture(create, overlay + '<g transform="translate(0 276)">' + settings + '</g>',
			account + alt + ' Внизу слева — «Создать пользователя».', fields),
	]);
}

export function userTable(users: TimewebUser[], owner: string) {
	const result = document.querySelector<HTMLElement>('#result figure')!;
	const columns = [...tabOrder, 'cron'] as const;
	const names = users.map(user => displayLogin(owner, user));
	let overlay = '';
	users.forEach((user, i) => {
		const y = i * 64;
		if (i) overlay += tableRow(407, 64, i, users.length);
		overlay += rect(110, 416 + y, 166, 49, '#f1f7f9');
		overlay += text(names[i], 120, (user.comment ? 436 : 445) + y, 155, 15, '#19354b');
		if (user.comment) overlay += text(user.comment, 120, 454 + y, 155, 12, '#5d708c');
		columns.forEach((key, j) => {
			const x = 280 + j * 32;
			if (key === 'cron') {
				if (!user.permissions.includes(key)) overlay += `<g opacity=".7">${rect(x, 430 + y, 16, 18, '#f1f7f9')}</g>`;
			} else {
				const color = user.permissions.includes(key) ? '#333' : '#bcc0c3';
				overlay += rect(x - 1, 429 + y, 18, 19, '#f1f7f9') +
					`<svg x="${x}" y="${431 + y}" width="16" height="16" viewBox="0 0 20 20" color="${color}" fill="${color}">${icons[key]}</svg>`;
			}
		});
	});
	return useCapture(result, overlay, 'Пользователи ' + names.join(', ') + '. Справа — замок, шестерёнка и крестик.', [], (users.length - 1) * 64);
}

// The panel expands under a restriction. Keep the tab bar, switch and list together at every length.
export function settingsScreen(figure: HTMLElement, user: TimewebUser, tab: Tab, rows: Setting[]) {
	const {markup, center} = tabs(user, 53, tab);
	const points: Arrow[] = [[Math.max(339, center + 112), 26, center + 13, 61]];
	const fields: Value[] = [];
	let body = '';
	let y = 96;
	rows.forEach(({label, on, resources}, index) => {
		const folder = tab === 'ftp';
		const height = 60 + (resources && !folder ? 56 + 28 * (resources.length - 1) : 0);
		body += rect(27, y, 662, height, index % 2 ? 'white' : '#f1f7f9') + rect(27, y, 662, 1, '#dfe9ef') +
			toggle(44, y + 20, on) + text(label, 165, y + 36, 515, 15, '#465b7b');
		if (on || tab === 'support') points.push([22, y + 51, 56, y + 37]);
		if (resources) {
			if (folder) {
				body += rect(439, y + 13, 237, 34, 'white', 4, '#dce8ee') + text(resources[0], 448, y + 35, 217, 15, '#222');
				fields.push({value: resources[0], box: [439, y + 13, 237, 34]});
				points.push([614, y - 16, 559, y + 17]);
			} else {
				body += rect(165, y + 55, 353, 34, 'white', 4, '#d4e4ec') +
					text(resources.at(-1)!, 174, y + 77, 302, 15, '#19354b') +
					rect(491, y + 60, 22, 24, 'url(#glass)', 3, '#d5e5ee') +
					`<path d="M497 ${y + 70}h10l-5 5Z" fill="#222"/>` +
					rect(525, y + 55, 97, 34, 'url(#glass)', 4, '#d4e4ec') +
					text('Добавить', 540, y + 77, 80, 15, '#19354b');
				points.push([556, y + 108, 502, y + 79], [657, y + 26, 607, y + 59]);
				if (resources.length > 1) {
					body += rect(165, y + 100, 353, height - 113, 'white', 4, '#d4e4ec');
					resources.slice(0, -1).forEach((value, i) => {
						body += text(value, 174, y + 121 + i * 28, 330, 15, '#19354b');
					});
				}
			}
		}
		y += height;
	});
	const height = y + 27;
	const overlay = styles + rect(0, 0, 716, height, '#f7fafc') +
		text('Настройки прав доступа к разделам', 15, 31, 400, 16, '#465b7b') +
		rect(15, 84, 686, height - 99, 'white', 3, '#e8f0f3') + markup + body +
		rect(27, y, 662, 1, '#dfe9ef');
	const alt = sections[tab] + '. ' + rows.map(row =>
		row.label + ' — ' + (row.resources?.join(', ') || (row.on ? 'вкл' : 'выкл'))).join('. ');
	const image = figure.querySelector('img')!;
	image.height = height * 3;
	figure.querySelector('a')!.dataset.pswpHeight = String(image.height);
	figure.querySelector('svg')!.setAttribute('viewBox', '0 0 716 ' + height);
	arrows(figure, points);
	show(figure, fields, {overlay, alt});
}
