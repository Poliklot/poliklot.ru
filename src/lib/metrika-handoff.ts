import type {Invitation} from './handoff-invitations.ts';
import {isDomain, readYandexAccess} from './yandex-accounts.ts';
export {yandexLogin} from './yandex-accounts.ts';

export const metrikaRights = {view: 'Просмотр', analytics: 'Аналитика', edit: 'Редактирование'};
export const switches = {'1': 'Включить', '0': 'Не включать'};
// Start with the settings shown on the original Metrika screenshot.
export const counterDefaults = {
	timezone: 'Москва (UTC+3)', currency: 'RUB', subdomains: '0', webvisor: '1',
} as const;

// Both the list and the screenshot use the control type in Metrika.
export function counterField(key: string, value: string) {
	if (key === 'name' || key === 'domain') return {text: value, copyable: true};

	let text = value;
	if (key === 'currency') {
		const name = new Intl.DisplayNames('ru', {type: 'currency', fallback: 'none'}).of(value);
		if (name) text = `${value} — ${name[0].toUpperCase()}${name.slice(1)}`;
	} else if (key === 'timezone' && /^Москва( \(UTC\+3\))?$/i.test(value)) {
		text = '(GMT+03:00) Москва, Санкт-Петербург';
	} else if (key === 'subdomains' || key === 'webvisor') {
		text = value === '1' ? 'поставьте галочку' : 'оставьте поле без галочки';
	}
	return {text, copyable: false};
}

const switchKeys = ['webvisor', 'subdomains'];
export const handoffKeys = ['domain', 'email', 'invite', 'name', 'timezone', 'currency', 'access', ...switchKeys];

// Use the same allowlist for links opened by clients and links built with the form.
export function parseHandoff(source: URLSearchParams, rows?: Invitation[]) {
	const params = new URLSearchParams();
	const read = (key: string) => source.get(key)?.trim() ?? '';

	const domain = read('domain').replace(/^https?:\/\//i, '').split(/[/?#]/)[0].toLowerCase();
	if (isDomain(domain)) params.set('domain', domain);
	const errors = readYandexAccess(source, params, rows, metrikaRights);
	if (read('domain') && !params.has('domain')) errors.set('domain', 'Укажите домен сайта, например example.ru.');

	for (const key of ['name', 'timezone']) {
		const value = read(key);
		if (!value) continue;
		if (value.length <= 80 && /^[\p{L}\p{N} .,:()_+&/«»'’"–—-]+$/u.test(value)) params.set(key, value);
		else errors.set(key, 'Используйте обычный текст до 80 символов.');
	}

	const currency = read('currency').toUpperCase();
	if (currency) {
		if (/^[A-Z]{3}$/.test(currency)) params.set('currency', currency);
		else errors.set('currency', 'Введите три латинские буквы, например RUB.');
	}

	for (const key of switchKeys) {
		const value = read(key);
		if (Object.hasOwn(switches, value)) params.set(key, value);
	}
	return {params, errors};
}

// Links sent before the form required all four settings still open with
// the same choices in the instructions, screenshots and sharing form.
export function guideParams(source: URLSearchParams) {
	const {params} = parseHandoff(source);
	for (const [key, value] of Object.entries(counterDefaults)) {
		if (!params.has(key)) params.set(key, value);
	}
	return params;
}

export function prepareShare(source: URLSearchParams, rows?: Invitation[]) {
	// Metrika also supports sharing just the counter settings.
	if (rows?.length === 1 && !rows[0].email.trim() && !rows[0].role && !rows[0].permissions.length) rows = undefined;
	const {params, errors} = parseHandoff(source, rows);
	if (!params.has('domain')) errors.set('domain', 'Укажите домен сайта, например example.ru.');
	if (params.has('email') && !params.has('access')) errors.set('access', 'Выберите права в Метрике.');
	for (const key of Object.keys(counterDefaults)) {
		if (!params.has(key) && !errors.has(key)) errors.set(key, 'Заполните настройку для клиента.');
	}
	return {params, errors};
}
