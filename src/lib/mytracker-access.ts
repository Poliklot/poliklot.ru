import {isDomain} from './yandex-accounts.ts';

export const myTrackerKeys = ['email', 'account', 'access', 'permission'];
export const myTrackerRoles = {view: 'Только чтение', manager: 'Менеджер', owner: 'Владелец'};
export const myTrackerPermissions = {
	manage: {label: 'Управление разрешениями других пользователей'},
	raw: {label: 'Выгрузка необработанных данных', field: 'Необработанные данные'},
	segments: {label: 'Выгрузка сегментов', field: 'Сегменты'},
	funnels: {label: 'Выгрузка воронок', field: 'Воронки'},
	paths: {label: 'Выгрузка путей', field: 'Пути'},
	protocol: {label: 'Расшифровка протокола'},
};
export type MyTrackerRole = keyof typeof myTrackerRoles;
export type MyTrackerPermission = keyof typeof myTrackerPermissions;

// The original owner-only article shared just the email and optional account.
// Only recognize that exact link format. New forms must supply an explicit role.
export function readMyTrackerLink(query: URLSearchParams) {
	if (query.has('email') && [...query.keys()].every(key => key === 'email' || key === 'account')) {
		const legacy = new URLSearchParams(query);
		legacy.set('access', 'owner');
		return parseMyTracker(legacy);
	}
	return parseMyTracker(query);
}

// MyTracker sends one invitation per form. Keep the full mailbox, including aliases.
export function parseMyTracker(source: URLSearchParams) {
	const params = new URLSearchParams();
	const errors = new Map<string, string>();
	const email = source.get('email')?.trim() ?? '';
	const [local, domain] = email.split('@');
	if (source.getAll('email').length === 1 && email.length <= 254 && local.length <= 64 &&
		/^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*@[a-z0-9.-]+$/i.test(email) && isDomain(domain)) {
		params.set('email', email);
	} else {
		errors.set('email', 'Укажите один полный адрес электронной почты.');
	}

	const account = source.get('account')?.trim() ?? '';
	if (source.getAll('account').length > 1 || !/^[\p{L}\p{N} .,:()_+&/«»'’"–—-]{0,80}$/u.test(account)) {
		errors.set('account', 'Укажите название аккаунта длиной до 80 символов.');
	} else if (account) {
		params.set('account', account);
	}

	const role = source.get('access') ?? '';
	const permissions = new Set(source.getAll('permission'));
	if (source.getAll('access').length !== 1 || !Object.hasOwn(myTrackerRoles, role)) {
		errors.set('access', 'Выберите роль в MyTracker.');
	} else if (role !== 'owner' && [...permissions].some(key => !Object.hasOwn(myTrackerPermissions, key))) {
		errors.set('permission', 'Проверьте разрешения MyTracker.');
	} else if (!errors.size) {
		params.set('access', role);
		// Owner permissions are fixed by MyTracker.
		if (role !== 'owner') {
			for (const key of Object.keys(myTrackerPermissions)) if (permissions.has(key)) params.append('permission', key);
		}
	}
	return {params, errors};
}
