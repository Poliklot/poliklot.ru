import {isDomain, readAccounts} from './yandex-accounts.ts';

export const webmasterRights = {edit: 'Редактирование', view: 'Просмотр', partial: 'Частичный доступ'};
export const webmasterSections = {
	indexing: 'Индексирование и поисковые запросы',
	appearance: 'Настройки представления в поиске',
	feeds: 'Управление фидами',
	reviews: 'Управление отзывами',
};
export const webmasterKeys = ['domain', 'email', 'access', 'section'];

export function siteAddress(domain: string) {
	return domain.startsWith('http://') ? domain : 'https://' + domain;
}

// Webmaster treats HTTP, HTTPS and www as distinct sites. Keep the requested
// variant, stripping paths, query strings and fragments from pasted URLs.
export function parseWebmaster(source: URLSearchParams) {
	const params = new URLSearchParams();
	const errors = new Map<string, string>();
	const raw = source.get('domain')?.trim().toLowerCase() ?? '';
	const host = raw.replace(/^https?:\/\//, '').split(/[/?#]/)[0];
	if (isDomain(host)) params.set('domain', raw.startsWith('http://') ? 'http://' + host : host);
	else errors.set('domain', 'Укажите адрес сайта, например https://example.ru.');

	readAccounts(source, params, errors, true);
	if (!params.has('email') && !errors.has('email')) errors.set('email', 'Укажите почту Яндекса.');

	const role = source.get('access') ?? '';
	if (!Object.hasOwn(webmasterRights, role)) errors.set('access', 'Выберите роль в Вебмастере.');
	else if (params.has('email')) params.set('access', role);

	if (role === 'partial') {
		const sections = new Set(source.getAll('section'));
		if (!sections.size || [...sections].some(key => !Object.hasOwn(webmasterSections, key))) {
			errors.set('section', 'Выберите разделы для частичного доступа.');
		} else if (params.has('email')) {
			for (const key of Object.keys(webmasterSections)) if (sections.has(key)) params.append('section', key);
		}
	}
	return {params, errors};
}
