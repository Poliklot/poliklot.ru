import {recipientLabel} from './handoff-copy';
import type {Invitation} from './handoff-invitations';
import {background, show, tableRow, text, type Value} from './handoff-screenshots';
import view from '../assets/metrika/access-view.png?url';
import analytics from '../assets/metrika/access-analytics.png?url';
import edit from '../assets/metrika/access-edit.png?url';
import {counterDefaults, counterField, metrikaRights, yandexLogin} from './metrika-handoff';

const accessShots = {view, analytics, edit};

// Values visible on the unmodified screenshots.
const examples = {name: 'Мой сайт', domain: 'example.ru'};
const settingsBoxes = {
	name: [36, 124, 488, 44],
	domain: [36, 228, 458, 44],
	timezone: [36, 392, 488, 44],
	currency: [36, 492, 488, 44],
} satisfies Record<string, Value['box']>;

function input({box: [x, y, w, h], value}: Value) {
	// Only replace the contents. Borders, dropdown arrows and clear icons
	// belong to the screenshot, including the native shadow of an open menu.
	return `<rect x="${x + 12}" y="${y + 10}" width="${w - 52}" height="${h - 20}" fill="white"/>
		${text(value, x + 20, y + 27, w - 64)}`;
}

async function settingsShot(params: URLSearchParams) {
	const figure = document.querySelector<HTMLElement>('#settings figure')!;
	const values: Value[] = [];
	let overlay = '';
	for (const key of Object.keys(settingsBoxes) as (keyof typeof settingsBoxes)[]) {
		const value = params.get(key);
		if (!value) continue;
		const {text, copyable} = counterField(key, value);
		const field = {box: settingsBoxes[key], value: text};
		if (copyable) values.push(field);
		// Keep the native labels when the screenshot already shows the requested option.
		if ((key === 'currency' || key === 'timezone') && text === counterField(key, counterDefaults[key]).text) continue;
		overlay += input(field);
	}
	for (const [key, y, initial] of [['subdomains', 316, '0'], ['webvisor', 592, '1']] as const) {
		const flag = params.get(key);
		if (!flag || flag === initial) continue;
		// Copy the actual checked or unchecked box from this same form.
		const sourceY = flag === '1' ? 284 : 316;
		overlay += `<svg x="35" y="${y - 1}" width="22" height="22" overflow="hidden"><use href="#screen" x="-35" y="${1 - sourceY}"/></svg>`;
	}
	if (!overlay) return;
	const png = await background(figure.querySelector('img')!.src);
	show(figure, values, {png, overlay, alt: 'Новый счётчик с данными из списка выше. Внизу — согласие с условиями и кнопка «Продолжить».'});
}

async function listShot(params: URLSearchParams) {
	if (!params.has('domain') && !params.has('name')) return;
	const domain = params.get('domain') ?? examples.domain;
	const name = params.get('name') ?? examples.name;
	const figure = document.querySelector<HTMLElement>('#select-counter figure')!;
	const values: Value[] = [];
	if (params.has('name')) values.push({box: [72, 206, 430, 24], value: name});
	if (params.has('domain')) values.push({box: [72, 230, 430, 23], value: domain});
	const png = await background(figure.querySelector('img')!.src);
	const overlay = `<rect x="72" y="207" width="430" height="48" fill="white"/>
		${text(name, 76, 226, 420)}
		${text(domain + ' • 12345678', 76, 244, 420, 12, '#717e99')}`;
	show(figure, values, {png, overlay, alt: `Счётчик «${name}» для сайта ${domain} в списке доступных счётчиков.`});
}

type Access = {login: string; role: keyof typeof metrikaRights | ''; rights: string};

function accessShotsForAccounts(accounts: Access[]) {
	const container = document.querySelector('#metrika-accounts')!;
	const example = document.querySelector<HTMLElement>('#add-user figure')!;
	example.remove();
	return accounts.map(async ({login, role, rights}) => {
		const figure = example.cloneNode(true) as HTMLElement;
		container.append(recipientLabel(login, 'логин', accounts.length > 1 && role ? rights : ''), figure);
		const src = accessShots[role || 'view'];
		const png = await background(src).catch(() => null);
		if (!png) return figure.remove();
		if (role) {
			// Move arrow 2 from the dropdown to the requested row.
			const row = Object.keys(metrikaRights).indexOf(role);
			const x = role === 'edit' ? 286 : 250;
			figure.querySelector('[data-arrow="2"]')!.setAttribute('transform', `translate(${x} ${262 + row * 36})`);
		}
		const field: Value = {box: [36, 98, 448, 44], value: login};
		show(figure, [field], {png, overlay: input(field), alt: `Логин ${login}. Права «${rights}».`});
	});
}

async function saveAccessShot(accounts: Access[]) {
	const figure = document.querySelector<HTMLElement>('#save-access figure')!;
	const png = await background(figure.querySelector('img')!.src);
	const rowTop = 400;
	const rowHeight = 48;
	const extraHeight = (accounts.length - 1) * rowHeight;
	const values: Value[] = [];
	// Repeat the captured row, keeping the rest of the page below the last one.
	const overlay = accounts.map(({login, rights}, index) => {
		const y = rowTop + index * rowHeight;
		values.push({box: [77, y, 200, rowHeight], value: login});
		return `${tableRow(rowTop, rowHeight, index, accounts.length)}
			<rect x="28" y="${y + 10}" width="32" height="28" fill="white"/>
			<text x="44" y="${y + 29}" text-anchor="middle" font-size="14" fill="#717e99">${index + 1}</text>
			<rect x="86" y="${y + 10}" width="184" height="28" fill="white"/>
			${text(login, 97, y + 29, 170)}
			<rect x="288" y="${y + 10}" width="180" height="28" fill="white"/>
			${text(rights, 298, y + 29, 170)}`;
	}).join('');
	const summary = accounts.map(({login, rights}) => `${login} — «${rights}»`).join(', ');
	const alt = `Настройка доступов. ${summary}. Под таблицей слева кнопка «Сохранить».`;
	show(figure, values, {png, overlay, alt, extraHeight});
}

export function personalizeScreenshots(params: URLSearchParams, recipients: Invitation[]) {
	const shots = [settingsShot(params), listShot(params)];
	if (recipients.length) {
		const accounts = recipients.map(person => {
			const role = person.role as Access['role'];
			return {login: yandexLogin(person.email), role, rights: metrikaRights[role || 'view']};
		});
		shots.push(...accessShotsForAccounts(accounts), saveAccessShot(accounts));
	}
	return Promise.allSettled(shots);
}
