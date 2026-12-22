import view from '../assets/metrika/access-view.png?url';
import analytics from '../assets/metrika/access-analytics.png?url';
import edit from '../assets/metrika/access-edit.png?url';
import {metrikaRights, switches, yandexLogin} from './metrika-handoff';

const accessShots = {view, analytics, edit};

// Coordinates are CSS pixels on the original 2× captures. The same rectangles
// position the text and the transparent copy buttons, at any display size.
type Box = [x: number, y: number, width: number, height: number];
type Value = {box: Box; value: string};
// Values visible on the unmodified screenshots.
const examples = {
	name: 'Мой сайт', domain: 'example.ru',
	timezone: '(GMT+03:00) Москва, Санкт-Петербург', currency: 'RUB',
};
const settingsBoxes = {
	name: [36, 124, 488, 44],
	domain: [36, 228, 458, 44],
	timezone: [36, 392, 488, 44],
	currency: [36, 492, 488, 44],
} satisfies Record<string, Box>;

function text(value: string, x: number, baseline: number, width: number, size = 14, color = '#1c212b') {
	const node = document.createElementNS('http://www.w3.org/2000/svg', 'text');
	node.setAttribute('x', String(x));
	node.setAttribute('y', String(baseline));
	node.setAttribute('fill', color);
	node.setAttribute('font-size', String(size));
	node.textContent = value;
	// Keep long values inside the single-line control, just as in the actual
	// form. The button copies the full string, also available in the article.
	return `<svg x="${x}" y="${baseline - size}" width="${width}" height="${size + 5}" viewBox="${x} ${baseline - size} ${width} ${size + 5}" overflow="hidden">${new XMLSerializer().serializeToString(node)}</svg>`;
}

function input({box: [x, y, w, h], value}: Value) {
	// Only replace the contents. Borders, dropdown arrows and clear icons
	// belong to the screenshot, including the native shadow of an open menu.
	return `<rect x="${x + 12}" y="${y + 10}" width="${w - 52}" height="${h - 20}" fill="white"/>
		${text(value, x + 20, y + 27, w - 64)}`;
}

function copyAreas(figure: HTMLElement, values: Value[], width: number, height: number) {
	const fields = figure.querySelector('[data-shot-fields]')!;
	for (const {box: [x, y, w, h], value} of values) {
		const button = document.createElement('button');
		button.type = 'button';
		button.dataset.shotCopy = value;
		button.title = `Скопировать «${value}»`;
		button.setAttribute('aria-label', button.title);
		Object.assign(button.style, {
			left: `${100 * x / width}%`, top: `${100 * y / height}%`,
			width: `${100 * w / width}%`, height: `${100 * h / height}%`,
		});
		fields.append(button);
	}
}

async function background(src: string) {
	const response = await fetch(src);
	if (!response.ok) throw new Error('Screenshot unavailable');
	const png = await response.blob();
	const reader = new FileReader();
	return new Promise<string>((resolve, reject) => {
		reader.onload = () => resolve(reader.result as string);
		reader.onerror = () => reject(reader.error);
		reader.readAsDataURL(png);
	});
}

function show(figure: HTMLElement, values: Value[], custom?: {png: string; overlay: string; alt: string}) {
	const link = figure.querySelector('a')!;
	const width = Number(link.dataset.pswpWidth) / 2;
	const height = Number(link.dataset.pswpHeight) / 2;
	copyAreas(figure, values, width, height);
	if (!custom) return;
	const {png, overlay, alt} = custom;
	const image = link.querySelector('img')!;
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * 2}" height="${height * 2}" viewBox="0 0 ${width} ${height}" font-family="Arial,sans-serif">
		<image id="screen" href="${png}" width="${width}" height="${height}"/>${overlay}</svg>`;

	// CSP allows data: images. A blob URL also works for opening a new tab.
	image.src = link.dataset.pswpSrc = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
	link.href = URL.createObjectURL(new Blob([svg], {type: 'image/svg+xml'}));
	image.alt = alt;
	link.setAttribute('aria-label', `Увеличить скриншот. ${alt}`);
}

async function settingsShot(params: URLSearchParams) {
	const figure = document.querySelector<HTMLElement>('#settings figure')!;
	const values: Value[] = [];
	let overlay = '';
	for (const key of Object.keys(settingsBoxes) as (keyof typeof settingsBoxes)[]) {
		const value = params.get(key);
		const box = settingsBoxes[key];
		values.push({box, value: value ?? examples[key]});
		if (!value) continue;
		// These choices are already selected in the Russian Metrika interface.
		if (key === 'currency' && value === 'RUB') continue;
		if (key === 'timezone' && /^Москва( \(UTC\+3\))?$/i.test(value)) continue;
		const currency = key === 'currency' ? new Intl.DisplayNames('ru', {type: 'currency', fallback: 'none'}).of(value) : null;
		overlay += input({box, value: currency ? `${value} — ${currency[0].toUpperCase()}${currency.slice(1)}` : value});
	}
	for (const [key, y, width, initial] of [['subdomains', 316, 170, '0'], ['webvisor', 592, 335, '1']] as const) {
		const flag = params.get(key) as keyof typeof switches | null;
		values.push({box: [36, y - 4, width, 28], value: switches[flag ?? initial]});
		if (!flag || flag === initial) continue;
		// Copy the actual checked or unchecked box from this same form.
		const sourceY = flag === '1' ? 284 : 316;
		overlay += `<svg x="35" y="${y - 1}" width="22" height="22" overflow="hidden"><use href="#screen" x="-35" y="${1 - sourceY}"/></svg>`;
	}
	if (!overlay) return show(figure, values);
	const png = await background(figure.querySelector('img')!.src);
	figure.querySelector('figcaption')!.textContent = 'Для настроек, которых нет в ссылке, показан пример. Вебвизор записывает действия посетителей. Включайте его осознанно.';
	show(figure, values, {png, overlay, alt: 'Новый счётчик с данными из списка выше. Внизу — согласие с условиями и кнопка «Продолжить».'});
}

async function listShot(params: URLSearchParams) {
	const domain = params.get('domain') ?? examples.domain;
	const name = params.get('name') ?? examples.name;
	const figure = document.querySelector<HTMLElement>('#select-counter figure')!;
	const values: Value[] = [
		{box: [72, 206, 430, 24], value: name},
		{box: [72, 230, 430, 23], value: domain},
	];
	if (!params.has('domain') && !params.has('name')) return show(figure, values);
	const png = await background(figure.querySelector('img')!.src);
	const overlay = `<rect x="72" y="207" width="430" height="48" fill="white"/>
		${text(name, 76, 226, 420)}
		${text(domain + ' • 12345678', 76, 244, 420, 12, '#717e99')}`;
	show(figure, values, {png, overlay, alt: `Счётчик «${name}» для сайта ${domain} в списке доступных счётчиков.`});
}

async function accessShotsForAccounts(params: URLSearchParams) {
	const accounts = params.getAll('email');
	const example = document.querySelector<HTMLElement>('#add-user figure')!;
	const role = params.get('access') as keyof typeof metrikaRights | null;
	const options: Value[] = [{box: [36, 184, 448, 44], value: metrikaRights[role ?? 'view']}];
	Object.values(metrikaRights).forEach((value, row) => {
		options.push({box: [36, 244 + row * 36, 448, 36], value});
	});
	if (!accounts.length) return show(example, options);
	const png = await background(accessShots[role ?? 'view']);
	if (role) {
		// Move arrow 2 from the field label to the requested row in the open menu.
		const row = Object.keys(metrikaRights).indexOf(role);
		const [, top, , height] = options[row + 1].box;
		const x = role === 'edit' ? 286 : 250;
		example.querySelector('[data-arrow="2"]')!.setAttribute('transform', `translate(${x} ${top + height / 2})`);
	}
	const figures = accounts.map((account, index) => {
		const figure = example.cloneNode(true) as HTMLElement;
		const login = yandexLogin(account);
		const field: Value = {box: [36, 98, 448, 44], value: login};
		const step = accounts.length > 1 ? `${index + 1} из ${accounts.length}. ` : '';
		const caption = role ? `Выберите «${metrikaRights[role]}» и нажмите «Сохранить».`
			: '«Просмотр» выбран по умолчанию. Уточните права у исполнителя.';
		figure.querySelector('figcaption')!.textContent = step + caption;
		show(figure, [field, ...options], {png, overlay: input(field), alt: `Новый пользователь. Логин ${login}. ${caption}`});
		return figure;
	});
	example.replaceWith(...figures);
}

export function personalizeScreenshots(params: URLSearchParams) {
	// A failed image request leaves that step's original screenshot and caption intact.
	return Promise.allSettled([settingsShot(params), listShot(params), accessShotsForAccounts(params)]);
}
