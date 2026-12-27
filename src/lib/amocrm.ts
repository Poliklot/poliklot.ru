import {parseCrmForms} from './crm-handoff.ts';

export const amoKeys = ['domain', 'integration', 'form', 'method'];

export function parseAmo(source: URLSearchParams) {
	const {params, errors, domain, forms} = parseCrmForms(source);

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

	const integration = name || (domain && domain.length <= 38 ? 'Заявки с ' + domain : 'Заявки с сайта');
	return {params, errors, domain, integration, forms, method};
}

// Only the account origin belongs in the message, even if a deal URL was pasted.
export function amoAccount(value: string) {
	const match = /^(?:https:\/\/)?([a-z0-9][a-z0-9-]{0,61}[a-z0-9])\.amocrm\.ru(?:[/?#]|$)/i.exec(value.trim());
	if (!match || match[1].toLowerCase() === 'www') return '';
	return 'https://' + match[1].toLowerCase() + '.amocrm.ru';
}
