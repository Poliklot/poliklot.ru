import {parseCrmForms} from './crm-handoff.ts';

export const ramexKeys = ['domain', 'form', 'also'];

export function parseRamex(source: URLSearchParams) {
	const {params, errors, domain, forms} = parseCrmForms(source);
	const also = source.get('also');
	let amoLink = '';
	if (source.getAll('also').length > 1 || (also !== null && also !== 'amocrm')) {
		errors.set('also', 'Проверьте выбор второй CRM.');
	} else if (also && !errors.size) {
		// Pass only the validated site and forms to the separate amoCRM guide.
		amoLink = '/articles/amocrm-access/' + (params.size ? '?' + params : '');
		params.set('also', also);
	}
	return {params, errors, domain, forms, amoLink};
}
