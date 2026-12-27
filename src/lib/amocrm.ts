import {isDomain} from './yandex-accounts.ts';

export const amoKeys = ['domain', 'integration', 'form', 'method'];
export const amoForms = {
	callback: 'Обратный звонок',
	product: 'Запрос из карточки товара',
	cart: 'Расчёт корзины',
	order: 'Оформление заказа',
	feedback: 'Обратная связь',
};

export function parseAmo(source: URLSearchParams) {
	const params = new URLSearchParams();
	const errors = new Map<string, string>();
	const raw = source.get('domain')?.trim() ?? '';
	const domain = raw.replace(/^https?:\/\//i, '').split(/[/?#]/)[0].toLowerCase();
	if (source.getAll('domain').length > 1 || (raw && !isDomain(domain))) {
		errors.set('domain', 'Укажите домен сайта, например example.ru.');
	} else if (domain) params.set('domain', domain);

	const method = source.get('method') ?? 'oauth';
	if (source.getAll('method').length > 1 || !['oauth', 'token'].includes(method)) {
		errors.set('method', 'Выберите способ подключения.');
	} else if (method === 'token') params.set('method', method);

	const name = source.get('integration')?.trim() ?? '';
	if (source.getAll('integration').length > 1 || (name && !/^[\p{L}\d][\p{L}\d ._()«»—–-]{0,47}$/u.test(name))) {
		errors.set('integration', 'Проверьте название интеграции.');
	} else if (method === 'token' && !name) {
		errors.set('integration', 'Укажите название действующей интеграции.');
	} else if (name) params.set('integration', name);

	const forms: string[] = [];
	for (const key of new Set(source.getAll('form'))) {
		if (!Object.hasOwn(amoForms, key)) {
			errors.set('form', 'Проверьте список форм.');
			continue;
		}
		params.append('form', key);
		forms.push(amoForms[key as keyof typeof amoForms]);
	}
	const integration = name || (domain && domain.length <= 38 ? 'Заявки с ' + domain : 'Заявки с сайта');
	return {params, errors, domain, integration, forms, method};
}

// Only the account origin belongs in the message, even if a deal URL was pasted.
export function amoAccount(value: string) {
	const match = /^(?:https:\/\/)?([a-z0-9][a-z0-9-]{0,61}[a-z0-9])\.amocrm\.ru(?:[/?#]|$)/i.exec(value.trim());
	if (!match || match[1].toLowerCase() === 'www') return '';
	return 'https://' + match[1].toLowerCase() + '.amocrm.ru';
}
