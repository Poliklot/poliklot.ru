import {appendInvitations, readInvitations, type Invitation} from './handoff-invitations.ts';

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

// Older links assign the same role and sections to all addresses.
export function yandexRecipients(params: URLSearchParams): Invitation[] {
	if (params.has('invite')) return readInvitations(params);
	return params.getAll('email').map(email => ({
		email, role: params.get('access') ?? '', permissions: params.getAll('section'),
	}));
}

function legacyInvitations(source: URLSearchParams, webmaster: boolean): Invitation[] {
	const role = source.get('access')?.trim() ?? '';
	const permissions = webmaster && role === 'partial' ? source.getAll('section') : [];
	return source.getAll('email').flatMap(value => value.split(/[,;\r\n]/))
		.map(value => value.trim()).filter(Boolean).map(email => ({email, role, permissions}));
}

export function readYandexAccess(source: URLSearchParams, params: URLSearchParams, rows: Invitation[] | undefined,
	roles: Record<string, string>, sections?: Record<string, string>) {
	const errors = new Map<string, string>();
	const legacy = !rows && !source.has('invite');
	const webmaster = Boolean(sections);
	const mixed = ['email', 'access', 'section', 'permission'].some(key => source.has(key));
	if ((!legacy && mixed) || (rows && source.has('invite')) || source.getAll('access').length > 1) {
		errors.set('email', 'Проверьте список специалистов.');
		return errors;
	}

	const invitations = rows ?? (legacy ? legacyInvitations(source, webmaster) : readInvitations(source));
	if (!invitations.length) {
		if (webmaster || !legacy || source.get('access')) {
			errors.set('email', webmaster ? 'Укажите почту Яндекса.' : 'Укажите логин или почту Яндекса.');
		}
		return errors;
	}

	const seen = new Set<string>();
	const recipients: Invitation[] = [];
	let length = 0;
	for (const [index, invitation] of invitations.entries()) {
		const suffix = index && !legacy ? String(index + 1) : '';
		const email = invitation.email.trim().toLowerCase();
		const login = yandexLogin(email);
		length += email.length + (index ? 1 : 0);
		if (!isAccount(email) || (webmaster && !email.includes('@'))) {
			errors.set('email' + suffix, webmaster ? 'Укажите почту Яндекса.' : 'Укажите логин или почту Яндекса.');
		} else if (length > 1000) {
			errors.set('email' + suffix, 'Список слишком длинный. Разделите его на несколько ссылок.');
		} else if (seen.has(login)) {
			// Old lists had one role, so duplicates could never disagree.
			if (legacy) continue;
			errors.set('email' + suffix, 'Этот логин уже есть в списке.');
		}
		seen.add(login);

		const role = Object.hasOwn(roles, invitation.role) ? invitation.role : '';
		// Old Metrika links can name a login without choosing access.
		if (!role && (webmaster || !legacy)) {
			errors.set('access' + suffix, webmaster ? 'Выберите роль в Вебмастере.' : 'Выберите права в Метрике.');
		}
		let permissions: string[] = [];
		if (sections && role === 'partial') {
			const selected = new Set(invitation.permissions);
			permissions = Object.keys(sections).filter(key => selected.has(key));
			if (!permissions.length || permissions.length !== selected.size) {
				errors.set('section' + suffix, 'Выберите разделы для частичного доступа.');
			}
		} else if (invitation.permissions.length) {
			errors.set('access' + suffix, 'Проверьте права специалиста.');
		}
		recipients.push({email, role, permissions});
	}

	if (errors.size) return errors;
	if (legacy || recipients.length === 1) {
		for (const {email} of recipients) params.append('email', email);
		const {role, permissions} = recipients[0];
		if (role) params.set('access', role);
		for (const key of permissions) params.append('section', key);
	} else {
		appendInvitations(params, recipients);
	}
	return errors;
}
