export function isDomain(value: string) {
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

export function readAccounts(source: URLSearchParams, params: URLSearchParams, errors: Map<string, string>, requireEmail: boolean) {
	const accounts = source.getAll('email').flatMap(value => value.split(/[,;\r\n]/))
		.map(value => value.trim().toLowerCase()).filter(Boolean);
	if (!accounts.every(account => isAccount(account) && (!requireEmail || account.includes('@')))) {
		errors.set('email', requireEmail ? 'Укажите полные адреса почты Яндекса.' : 'Проверьте почту или логин. Разделите адреса запятой или переносом строки.');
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
}
