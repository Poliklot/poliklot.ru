import {isDomain} from './yandex-accounts.ts';

export const myTrackerKeys = ['email', 'account', 'access', 'permission', 'invite'];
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

export type MyTrackerRecipient = {email: string; role: MyTrackerRole; permissions: MyTrackerPermission[]};
type Invitation = {email: string; role: string; permissions: string[]};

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

export function parseMyTracker(source: URLSearchParams) {
	const accounts = source.getAll('account');
	const account = accounts.length > 1 ? null : accounts[0] ?? '';
	if (source.has('invite')) {
		if (['email', 'access', 'permission'].some(key => source.has(key))) {
			return prepareMyTracker(account, []);
		}
		return prepareMyTracker(account, source.getAll('invite').map(value => {
			const [email, role = '', ...permissions] = value.split(',');
			return {email, role, permissions};
		}));
	}

	const emails = source.getAll('email');
	const roles = source.getAll('access');
	return prepareMyTracker(account, [{
		email: emails.length === 1 ? emails[0] : '',
		role: roles.length === 1 ? roles[0] : '',
		permissions: source.getAll('permission'),
	}]);
}

function isMailbox(email: string) {
	const [local, domain] = email.split('@');
	return email.length <= 254 && local.length <= 64 &&
		/^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*@[a-z0-9.-]+$/i.test(email) && isDomain(domain);
}

export function prepareMyTracker(name: string | null, invitations: Invitation[]) {
	const params = new URLSearchParams();
	const errors = new Map<string, string>();
	const recipients: MyTrackerRecipient[] = [];
	const account = name?.trim();
	if (account === undefined || !/^[\p{L}\p{N} .,:()_+&/«»'’"–—-]{0,80}$/u.test(account)) {
		errors.set('account', 'Укажите название аккаунта длиной до 80 символов.');
	}

	const seen = new Set<string>();
	if (!invitations.length) errors.set('email', 'Проверьте список специалистов.');
	invitations.forEach((invitation, index) => {
		const email = invitation.email.trim();
		const {role, permissions} = invitation;
		const suffix = index ? String(index + 1) : '';
		if (!isMailbox(email)) errors.set('email' + suffix, 'Укажите полный адрес электронной почты.');
		else if (seen.has(email.toLowerCase())) errors.set('email' + suffix, 'Этот адрес уже есть в списке.');
		seen.add(email.toLowerCase());

		if (!Object.hasOwn(myTrackerRoles, role)) errors.set('access' + suffix, 'Выберите роль в MyTracker.');
		if (permissions.some(key => !Object.hasOwn(myTrackerPermissions, key))) {
			errors.set('permission' + suffix, 'Проверьте разрешения MyTracker.');
		}
		if (errors.size) return;
		const keys = Object.keys(myTrackerPermissions) as MyTrackerPermission[];
		recipients.push({
			email, role: role as MyTrackerRole,
			permissions: role === 'owner' ? [] : keys.filter(key => permissions.includes(key)),
		});
	});

	// Never share a partial list. Each repeated parameter is one complete invitation.
	// Commas cannot occur in a validated mailbox, role or permission.
	if (errors.size) return {params, errors, recipients: []};
	if (recipients.length === 1) {
		const {email, role, permissions} = recipients[0];
		params.set('email', email);
		if (account) params.set('account', account);
		params.set('access', role);
		for (const key of permissions) params.append('permission', key);
	} else {
		if (account) params.set('account', account);
		for (const {email, role, permissions} of recipients) {
			params.append('invite', [email, role, ...permissions].join(','));
		}
	}
	return {params, errors, recipients};
}
