import {isDomain} from './yandex-accounts.ts';

export const myTrackerKeys = ['email', 'account'];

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

	const account = source.get('account')?.trim();
	if (account) {
		if (source.getAll('account').length === 1 && account.length <= 80 && /^[\p{L}\p{N} .,:()_+&/«»'’"–—-]+$/u.test(account)) {
			params.set('account', account);
		} else {
			errors.set('account', 'Укажите название аккаунта длиной до 80 символов.');
		}
	}
	return {params, errors};
}
