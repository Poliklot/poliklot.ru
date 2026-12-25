import {isDomain} from './yandex-accounts.ts';

export const timewebKeys = ['domain', 'suffix', 'permission'];
export const timewebPermissions = {
	ftp: 'Доступ к файлам по FTP',
	sites: 'Работа с сайтами',
	support: 'Обратная связь',
	db: 'Базы данных',
	cron: 'Crontab',
	logs: 'Доступ к управлению логами',
};
export type TimewebPermission = keyof typeof timewebPermissions;
export const timewebDefaults = Object.keys(timewebPermissions) as TimewebPermission[];

// The owner creates the account in Timeweb. Only the login ending is suggested here.
export function parseTimeweb(source: URLSearchParams) {
	const params = new URLSearchParams();
	const errors = new Map<string, string>();
	const raw = source.get('domain')?.trim() ?? '';
	const domain = raw.replace(/^https?:\/\//i, '').split(/[/?#]/)[0].toLowerCase();
	if (source.getAll('domain').length > 1 || (raw && !isDomain(domain))) {
		errors.set('domain', 'Укажите домен сайта, например example.ru.');
	} else if (domain) params.set('domain', domain);

	const suffix = (source.get('suffix') ?? 'dev').trim().toLowerCase();
	if (source.getAll('suffix').length > 1 || !/^[a-z][a-z0-9]{0,7}$/.test(suffix)) {
		errors.set('suffix', 'Введите от 1 до 8 латинских букв или цифр. Начните с буквы.');
	} else params.set('suffix', suffix);

	const selected = new Set(source.has('permission') ? source.getAll('permission') : timewebDefaults);
	const permissions = timewebDefaults.filter(key => selected.has(key));
	if (!permissions.length || permissions.length !== selected.size) {
		errors.set('permission', 'Выберите хотя бы один раздел.');
	} else if (selected.has('logs') && !selected.has('sites')) {
		errors.set('permission', 'Для логов нужен доступ к разделу «Работа с сайтами».');
	} else {
		for (const key of permissions) params.append('permission', key);
	}
	return {params, errors, permissions};
}
