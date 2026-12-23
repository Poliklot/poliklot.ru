import {recipientLabel} from './handoff-copy';
import type {Invitation} from './handoff-invitations';
import {background, show, tableRow, text, type Value} from './handoff-screenshots';
import {siteAddress, webmasterRights, webmasterSections} from './webmaster-access';
import {yandexLogin} from './yandex-accounts';

type Access = {email: string; role: keyof typeof webmasterRights; permissions: string[]};

function field(value: string, x: number, y: number, width: number, fill = 'white', size = 14, color = '#222') {
	return `<rect x="${x - 1}" y="${y - 16}" width="${width + 1}" height="22" fill="${fill}"/>${text(value, x, y, width, size, color)}`;
}

async function siteShot(selector: string, overlay: string, alt: string, values: Value[] = [], extraHeight = 0) {
	const figure = document.querySelector<HTMLElement>(selector + ' figure')!;
	const png = await background(figure.querySelector('img')!.src);
	show(figure, values, {png, overlay, alt, extraHeight});
}

function userShots(recipients: Access[]) {
	const container = document.querySelector('#recipients')!;
	const view = container.querySelector('figure')!;
	container.replaceChildren();
	return recipients.map(async ({email, role, permissions}) => {
		const source = role === 'view' ? view : document.querySelector<HTMLTemplateElement>('#' + role)!.content.querySelector('figure')!;
		const figure = document.importNode(source, true);
		const sections = permissions.map(key => webmasterSections[key as keyof typeof webmasterSections]);
		container.append(recipientLabel(email, 'почту', webmasterRights[role], sections), figure);
		const src = figure.querySelector('img')!.src;
		const png = await background(src).catch(() => null);
		if (!png) return figure.remove();
		let overlay = field(email, 49, 98, 330, 'white', 13);
		if (role === 'partial') {
			// The native capture has all four boxes checked. Clear only unrequested sections.
			Object.keys(webmasterSections).forEach((key, index) => {
				if (permissions.includes(key)) return;
				const y = 293 + 23.6 * index;
				overlay += `<rect x="62" y="${y - 1}" width="20" height="19.5" fill="white"/>
					<rect x="64" y="${y + 0.5}" width="16" height="16" rx="4" fill="white" stroke="#d9d9d9"/>`;
			});
		}
		const alt = `Добавить пользователя ${email}. Роль «${webmasterRights[role]}». ${sections.join(', ')}`;
		show(figure, [{value: email, box: [40, 78, 352, 32]}], {png, overlay, alt});
	});
}

export function personalizeWebmaster(domain: string, recipients: Invitation[]) {
	const url = siteAddress(domain);
	const host = url.split('://')[1];
	const header = field(url, 192, 126, 505, 'white', 14, '#04c');
	// Only the site address is known. The owner gets the real tag from Webmaster.
	const verification = `<rect x="301" y="46" width="515" height="32" fill="white"/>
		<g font-weight="bold" letter-spacing="-0.35">${text(url, 303, 69, 512, 22, '#232323')}</g>`;
	const shots = [
		siteShot('#site', field(host, 64, 205, 169, 'white', 13) + field(url, 76, 261, 336),
			`Поиск сайта по домену ${host}. Выберите ${url}.`, [{value: host, box: [36, 181, 236, 40]}]),
		siteShot('#new-site .shot-address', field(url, 61, 135, 480), `Адрес сайта ${url}. Справа кнопка «Добавить».`,
			[{value: url, box: [48, 110, 530, 40]}]),
		siteShot('#verification', verification, `Подтверждение прав на ${url}. Выберите вкладку «Метатег».`),
		siteShot('#metatag', verification + field(url + '.', 532, 388, 283),
			`Подтверждение прав на ${url}. Скопируйте всю строку с yandex-verification в Вебмастере. После установки нажмите «Подтвердить».`),
		siteShot('#settings', field(url, 63, 124, 180, '#f2f2f2', 13), `Настройки сайта ${url}. Выберите «Права доступа».`),
		siteShot('#access', header, `Управление доступом к ${url}. Кнопка «Добавить» над списком пользователей.`),
	];
	let rows = '';
	let extraHeight = 0;
	let alt = `Список пользователей сайта ${url}.`;
	if (recipients.length) {
		const accounts = recipients as Access[];
		shots.push(...userShots(accounts));
		const rowHeight = 67;
		extraHeight = (accounts.length - 1) * rowHeight;
		// The original arrow follows the last row as the table grows.
		const arrow = document.querySelector('#check [data-arrow]')!;
		for (let i = 1; i < accounts.length; i++) {
			const copy = arrow.cloneNode(true) as SVGElement;
			copy.setAttribute('transform', `translate(0 ${-i * rowHeight}) ` + arrow.getAttribute('transform'));
			arrow.after(copy);
		}
		rows = accounts.map(({email, role}, i) => {
			const offset = i * rowHeight;
			const login = yandexLogin(email);
			alt += ` ${login} — «${webmasterRights[role]}».`;
			return tableRow(345, rowHeight, i, accounts.length)
				+ field(login, 110, 380 + offset, 147)
				+ field(webmasterRights[role], 464, 382 + offset, 120, '#f2f2f2', 13);
		}).join('');
	}
	shots.push(siteShot('#check', header + rows, alt, [], extraHeight));
	return Promise.allSettled(shots);
}
