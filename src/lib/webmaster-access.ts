import type {Invitation} from './handoff-invitations.ts';
import {isDomain, readYandexAccess} from './yandex-accounts.ts';

export const webmasterRights = {edit: 'Редактирование', view: 'Просмотр', partial: 'Частичный доступ'};
export const webmasterSections = {
	indexing: 'Индексирование и поисковые запросы',
	appearance: 'Настройки представления в поиске',
	feeds: 'Управление фидами',
	reviews: 'Управление отзывами',
};
export const webmasterKeys = ['domain', 'email', 'invite', 'access', 'section'];

export function siteAddress(domain: string) {
	return domain.startsWith('http://') ? domain : 'https://' + domain;
}

// Webmaster treats HTTP, HTTPS and www as distinct sites. Keep the requested
// variant, stripping paths, query strings and fragments from pasted URLs.
export function parseWebmaster(source: URLSearchParams, rows?: Invitation[]) {
	const params = new URLSearchParams();
	const raw = source.get('domain')?.trim().toLowerCase() ?? '';
	const host = raw.replace(/^https?:\/\//, '').split(/[/?#]/)[0];
	if (isDomain(host)) params.set('domain', raw.startsWith('http://') ? 'http://' + host : host);
	const errors = readYandexAccess(source, params, rows, webmasterRights, webmasterSections);
	if (!params.has('domain')) errors.set('domain', 'Укажите адрес сайта, например https://example.ru.');
	return {params, errors};
}
