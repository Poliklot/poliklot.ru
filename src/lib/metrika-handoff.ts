export const metrikaRights = {view: 'Просмотр', analytics: 'Аналитика', edit: 'Редактирование'};
export const webmasterRights = {view: 'Просмотр', edit: 'Редактирование'};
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

const choices = {access: metrikaRights, webmaster: webmasterRights, webvisor: switches, subdomains: switches};
export const handoffKeys = ['domain', 'email', 'name', 'timezone', 'currency', ...Object.keys(choices)];

function isDomain(value: string) {
	const labels = value.split('.');
	return value.length <= 253 && labels.length > 1 && !/^\d+$/.test(labels.at(-1)!) &&
		labels.every(label => /^[\p{L}\d](?:[\p{L}\d-]{0,61}[\p{L}\d])?$/u.test(label));
}

export function yandexLogin(email: string) {
	// Keep the full login for accounts on a company's own domain.
	return email.replace(/@(?:ya\.ru|yandex\.(?:ru|com|by|kz|ua))$/i, '');
}

function isAccount(value: string) {
	const [login, host, extra] = value.split('@');
	return value.length <= 254 && extra === undefined &&
		/^[a-z\d][a-z\d._-]{0,63}$/i.test(login) && !login.endsWith('.') && !login.includes('..') &&
		(host === undefined || isDomain(host));
}

// Use the same allowlist for links opened by clients and links built with the form.
export function parseHandoff(source: URLSearchParams) {
	const params = new URLSearchParams();
	const errors = new Map<string, string>();
	const read = (key: string) => source.get(key)?.trim() ?? '';

	const domain = read('domain').replace(/^https?:\/\//i, '').split(/[/?#]/)[0].toLowerCase();
	if (read('domain')) {
		if (isDomain(domain)) params.set('domain', domain);
		else errors.set('domain', 'Укажите домен сайта, например example.ru.');
	}

	const accounts = source.getAll('email').flatMap(value => value.split(/[,;\r\n]/))
		.map(value => value.trim().toLowerCase()).filter(Boolean);
	if (!accounts.every(isAccount)) {
		errors.set('email', 'Проверьте почту или логин. Разделите адреса запятой или переносом строки.');
	} else if (accounts.join('\n').length > 1000) {
		errors.set('email', 'Список слишком длинный. Разделите его на несколько ссылок.');
	} else {
		const seen = new Set<string>();
		for (const email of accounts) {
			const login = yandexLogin(email);
			if (!seen.has(login)) params.append('email', email);
			seen.add(login);
		}
	}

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

	for (const [key, options] of Object.entries(choices)) {
		const value = read(key);
		if (!value || !Object.hasOwn(options, value)) continue;
		if ((key === 'access' || key === 'webmaster') && !params.has('email')) {
			if (!errors.has('email')) errors.set('email', 'Укажите, кому нужен доступ, или уберите выбранные права.');
		} else {
			params.set(key, value);
		}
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

export function prepareShare(source: URLSearchParams) {
	const {params, errors} = parseHandoff(source);
	if (!params.has('domain')) errors.set('domain', 'Укажите домен сайта, например example.ru.');
	if (params.has('email') && !params.has('access')) errors.set('access', 'Выберите права в Метрике.');
	for (const key of Object.keys(counterDefaults)) {
		if (!params.has(key) && !errors.has(key)) errors.set(key, 'Заполните настройку для клиента.');
	}
	return {params, errors};
}
