import {copyValue} from './handoff-copy';
import {background, show, tableRow, text, type Value} from './handoff-screenshots';
import {siteAddress, webmasterRights, webmasterSections} from './webmaster-access';
import {yandexLogin} from './yandex-accounts';

type Access = {emails: string[]; role: keyof typeof webmasterRights; sections: string[]};

function field(value: string, x: number, y: number, width: number, fill = 'white', size = 14, color = '#222') {
	return `<rect x="${x - 1}" y="${y - 16}" width="${width + 1}" height="22" fill="${fill}"/>${text(value, x, y, width, size, color)}`;
}

async function siteShot(selector: string, overlay: string, alt: string, values: Value[] = [], extraHeight = 0) {
	const figure = document.querySelector<HTMLElement>(selector + ' figure')!;
	const png = await background(figure.querySelector('img')!.src);
	show(figure, values, {png, overlay, alt, extraHeight});
}

async function userShots({emails, role, sections}: Access) {
	const container = document.querySelector('#recipients')!;
	const source = role === 'view' ? container : document.querySelector<HTMLTemplateElement>('#' + role)!.content;
	const example = source.querySelector('figure')!;
	const figures = emails.map(() => document.importNode(example, true));
	// Keep the copyable addresses visible even if the image request fails.
	container.replaceChildren(...figures.flatMap((figure, i) => [copyValue(emails[i], 'почту'), figure]));
	const png = await background(figures[0].querySelector('img')!.src);
	let boxes = '';
	if (role === 'partial') {
		// The native capture has all four boxes checked. Clear only unrequested sections.
		Object.keys(webmasterSections).forEach((key, index) => {
			if (sections.includes(key)) return;
			const y = 293 + 23.6 * index;
			boxes += `<rect x="62" y="${y - 1}" width="20" height="19.5" fill="white"/>
				<rect x="64" y="${y + 0.5}" width="16" height="16" rx="4" fill="white" stroke="#d9d9d9"/>`;
		});
	}
	figures.forEach((figure, index) => {
		const value = emails[index];
		const overlay = field(value, 49, 98, 330, 'white', 13) + boxes;
		const alt = `Добавить пользователя ${value}. Роль «${webmasterRights[role]}».`;
		show(figure, [{value, box: [40, 78, 352, 32]}], {png, overlay, alt});
	});
}

export function personalizeWebmaster(domain: string, access?: Access) {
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
	if (access) {
		shots.push(userShots(access));
		const logins = access.emails.map(yandexLogin);
		const role = webmasterRights[access.role];
		const rowHeight = 67;
		extraHeight = (logins.length - 1) * rowHeight;
		rows = logins.map((login, i) => {
			const offset = i * rowHeight;
			return tableRow(345, rowHeight, i, logins.length)
				+ field(login, 110, 380 + offset, 147)
				+ field(role, 464, 382 + offset, 120, '#f2f2f2', 13);
		}).join('');
		alt += ` ${logins.join(', ')} — «${role}».`;
	}
	shots.push(siteShot('#check', header + rows, alt, [], extraHeight));
	return Promise.allSettled(shots);
}
