import {isDomain} from './yandex-accounts.ts';

export const crmForms = {
	callback: 'Обратный звонок',
	product: 'Запрос из карточки товара',
	cart: 'Расчёт корзины',
	order: 'Оформление заказа',
	feedback: 'Обратная связь',
};

export function parseCrmForms(source: URLSearchParams) {
	const params = new URLSearchParams();
	const errors = new Map<string, string>();
	const raw = source.get('domain')?.trim() ?? '';
	const domain = raw.replace(/^https?:\/\//i, '').split(/[/?#]/)[0].toLowerCase();
	if (source.getAll('domain').length > 1 || (raw && !isDomain(domain))) {
		errors.set('domain', 'Укажите домен сайта, например example.ru.');
	} else if (domain) params.set('domain', domain);

	const forms: string[] = [];
	for (const key of new Set(source.getAll('form'))) {
		if (!Object.hasOwn(crmForms, key)) {
			errors.set('form', 'Проверьте список форм.');
			continue;
		}
		params.append('form', key);
		forms.push(crmForms[key as keyof typeof crmForms]);
	}
	return {params, errors, domain, forms};
}
