import {isDomain} from './yandex-accounts.ts';

export const captchaKeys = ['domain', 'captcha'];
export const defaultCaptcha = 'site-captcha';

// The site address in the guide is readable. The host in Cloud matches the browser's ASCII hostname.
export function parseCaptcha(source: URLSearchParams) {
	const params = new URLSearchParams();
	const errors = new Map<string, string>();
	const raw = source.get('domain')?.trim() ?? '';
	const domain = raw.replace(/^https?:\/\//i, '').split(/[/?#]/)[0].toLowerCase();
	let host = '';
	if (raw || source.has('domain')) {
		if (source.getAll('domain').length === 1 && isDomain(domain)) {
			try {
				const ascii = new URL('https://' + domain).hostname;
				if (isDomain(ascii)) host = ascii;
			} catch { /* Invalid internationalized domain. */ }
		}
		if (host) params.set('domain', domain);
		else errors.set('domain', 'Укажите домен сайта, например example.ru.');
	}
	const captcha = (source.get('captcha') ?? defaultCaptcha).trim().toLowerCase();
	if (source.getAll('captcha').length > 1 || !/^[a-z][a-z0-9-]{0,61}[a-z0-9]$/.test(captcha)) {
		errors.set('captcha', 'От 2 до 63 латинских букв, цифр или дефисов. Начните с буквы, закончите буквой или цифрой.');
	} else params.set('captcha', captcha);
	return {params, errors, captcha, host};
}
