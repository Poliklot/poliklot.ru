import view from '../assets/metrika/access-view.png?url';
import analytics from '../assets/metrika/access-analytics.png?url';
import edit from '../assets/metrika/access-edit.png?url';
import {counterDefaults, counterField, metrikaRights, yandexLogin} from './metrika-handoff';

const accessShots = {view, analytics, edit};

// Text, copy buttons and arrows share the same CSS pixel coordinates,
// independent of the capture's pixel density.
type Box = [x: number, y: number, width: number, height: number];
type Value = {box: Box; value: string};
// Values visible on the unmodified screenshots.
const examples = {name: 'Мой сайт', domain: 'example.ru'};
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

function show(figure: HTMLElement, values: Value[], custom: {png: string; overlay: string; alt: string; extraHeight?: number}) {
	const link = figure.querySelector('a')!;
	const image = link.querySelector('img')!;
	const viewBox = figure.querySelector<SVGSVGElement>('[data-shot-fields] > svg')!.viewBox.baseVal;
	const {width, height: originalHeight} = viewBox;
	const {png, overlay, alt, extraHeight = 0} = custom;
	const height = originalHeight + extraHeight;
	if (extraHeight) {
		// Additional table rows push the footer and its arrow down together.
		viewBox.y = -extraHeight;
		viewBox.height = height;
		const pixels = Math.round(height * Number(link.dataset.pswpWidth) / width);
		link.dataset.pswpHeight = String(pixels);
		image.height = pixels;
	}
	copyAreas(figure, values, width, height);
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${link.dataset.pswpWidth}" height="${link.dataset.pswpHeight}" viewBox="0 0 ${width} ${height}" font-family="Arial,sans-serif">
		<image id="screen" href="${png}" width="${width}" height="${originalHeight}"/>${overlay}</svg>`;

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

async function accessShotsForAccounts(logins: string[], role: keyof typeof metrikaRights | null) {
	const example = document.querySelector<HTMLElement>('#add-user figure')!;
	// Reserve every dialog before the browser scrolls to #save-access.
	const extra = logins.slice(1).map(() => example.cloneNode(true) as HTMLElement);
	example.after(...extra);
	const png = await background(accessShots[role ?? 'view']).catch(() => null);
	if (!png) {
		for (const figure of extra) figure.remove();
		return;
	}
	[example, ...extra].forEach((figure, index) => {
		if (role) {
			// Move arrow 2 from the dropdown to the requested row.
			const row = Object.keys(metrikaRights).indexOf(role);
			const x = role === 'edit' ? 286 : 250;
			figure.querySelector('[data-arrow="2"]')!.setAttribute('transform', `translate(${x} ${262 + row * 36})`);
		}
		const login = logins[index];
		const field: Value = {box: [36, 98, 448, 44], value: login};
		show(figure, [field], {png, overlay: input(field), alt: `Логин ${login}. Права «${metrikaRights[role ?? 'view']}».`});
	});
}

async function saveAccessShot(logins: string[], rights: string) {
	const figure = document.querySelector<HTMLElement>('#save-access figure')!;
	const png = await background(figure.querySelector('img')!.src);
	const rowTop = 400;
	const rowHeight = 48;
	const extraHeight = (logins.length - 1) * rowHeight;
	const values: Value[] = [];
	// Repeat the captured row, keeping the rest of the page below the last one.
	const overlay = logins.map((login, index) => {
		const y = rowTop + index * rowHeight;
		values.push({box: [77, y, 200, rowHeight], value: login});
		const clip = index === logins.length - 1 ? '100%' : rowHeight;
		return `<svg y="${y}" height="${clip}" overflow="hidden"><use href="#screen" y="-${rowTop}"/></svg>
			<rect x="28" y="${y + 10}" width="32" height="28" fill="white"/>
			<text x="44" y="${y + 29}" text-anchor="middle" font-size="14" fill="#717e99">${index + 1}</text>
			<rect x="86" y="${y + 10}" width="184" height="28" fill="white"/>
			${text(login, 97, y + 29, 170)}
			<rect x="288" y="${y + 10}" width="180" height="28" fill="white"/>
			${text(rights, 298, y + 29, 170)}`;
	}).join('');
	const alt = `Настройка доступов. ${logins.join(', ')} — «${rights}». Под таблицей слева кнопка «Сохранить».`;
	show(figure, values, {png, overlay, alt, extraHeight});
}

export function personalizeScreenshots(params: URLSearchParams) {
	const shots = [settingsShot(params), listShot(params)];
	const logins = params.getAll('email').map(yandexLogin);
	if (logins.length) {
		const role = params.get('access') as keyof typeof metrikaRights | null;
		shots.push(accessShotsForAccounts(logins, role), saveAccessShot(logins, metrikaRights[role ?? 'view']));
	}
	// A failed image request leaves that step's original screenshot intact.
	return Promise.allSettled(shots);
}
