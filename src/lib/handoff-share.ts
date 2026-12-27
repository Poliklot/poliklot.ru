import type {Invitation} from './handoff-invitations';
import {guideParams, prepareShare} from './metrika-handoff';
import {prepareMyTracker, readMyTrackerLink} from './mytracker-access';
import {parseCaptcha} from './smartcaptcha';
import {hasScope, parseTimeweb, type Section, type TimewebUser} from './timeweb-access';
import {parseWebmaster} from './webmaster-access';
import {yandexRecipients} from './yandex-accounts';
import {parseAmo} from './amocrm';
import {parseCrmForms} from './crm-handoff';

function readLink(service: string, query: URLSearchParams) {
	if (service === 'mytracker') return readMyTrackerLink(query);
	const params = service === 'metrika' ? guideParams(query) : parseWebmaster(query).params;
	return {params, recipients: yandexRecipients(params)};
}

function setupRows<T>(form: HTMLFormElement, service: string, recipients: T[], updateLink: () => void,
	init: (row: HTMLElement, person?: T) => void) {
	const list = form.querySelector<HTMLElement>('[data-specialists]')!;
	const template = list.querySelector<HTMLElement>('[data-specialist]')!;
	template.remove();
	const addButton = form.querySelector<HTMLButtonElement>('[data-add-specialist]')!;
	const rows = () => Array.from(list.querySelectorAll<HTMLElement>('[data-specialist]'));

	function numberRows() {
		rows().forEach((row, i, all) => {
			const title = 'Специалист ' + (i + 1);
			row.setAttribute('aria-label', title);
			row.querySelector('h3')!.textContent = title;
			if (service === 'metrika') {
				const email = row.querySelector('input')!;
				email.required = row.querySelector('select')!.required = all.length > 1;
				email.placeholder = email.required ? 'login' : 'Необязательно';
			}
			const remove = row.querySelector('button')!;
			remove.hidden = all.length === 1;
			remove.setAttribute('aria-label', 'Удалить специалиста ' + (i + 1));
		});
	}

	function add(person?: T) {
		const row = template.cloneNode(true) as HTMLElement;
		init(row, person);
		row.querySelector('button')!.addEventListener('click', () => {
			const next = row.nextElementSibling ?? row.previousElementSibling;
			row.remove();
			numberRows();
			updateLink();
			next?.querySelector('input')?.focus();
		});
		list.append(row);
		return row.querySelector('input')!;
	}

	if (recipients.length) recipients.forEach(add);
	else add();
	numberRows();
	addButton.addEventListener('click', () => {
		const first = add();
		numberRows();
		updateLink();
		first.focus();
	});

	return rows;
}

export function setupShare(form: HTMLFormElement, service: string, query: URLSearchParams, updateLink: () => void) {
	if (service === 'smartcaptcha' || service === 'amocrm' || service === 'ramex') {
		function parse(source: URLSearchParams) {
			if (service === 'ramex') return parseCrmForms(source);
			if (service === 'smartcaptcha') return parseCaptcha(source);
			const result = parseAmo(source);
			const name = form.querySelector<HTMLInputElement>('[name=integration]')!;
			name.required = result.method === 'token';
			name.placeholder = name.required ? 'Название действующей интеграции' : result.integration;
			return result;
		}
		const {params} = parse(query);
		const fields = form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[name]');
		for (const field of fields) {
			if (field instanceof HTMLInputElement && field.type === 'checkbox') {
				field.checked = params.getAll(field.name).includes(field.value);
			} else field.value = params.get(field.name) ?? field.value;
		}
		return () => {
			const source = new URLSearchParams();
			for (const [key, value] of new FormData(form)) if (typeof value === 'string') source.append(key, value);
			const result = parse(source);
			for (const field of fields) field.setCustomValidity(result.errors.get(field.name) ?? '');
			return result;
		};
	}
	if (service === 'timeweb') return setupTimewebShare(form, query, updateLink);
	const {params, recipients} = readLink(service, query);
	const fields = form.querySelectorAll<HTMLInputElement | HTMLSelectElement>(':scope > .fields > label [name]');
	for (const field of fields) field.value = params.get(field.name) ?? '';
	const rows = setupRows<Invitation>(form, service, recipients, updateLink, (row, person) => {
		const email = row.querySelector('input')!;
		const role = row.querySelector('select')!;
		if (person) {
			email.value = person.email;
			role.value = person.role;
		}
		const options = row.querySelector('fieldset');
		if (options) {
			const boxes = options.querySelectorAll('input');
			if (person) for (const box of boxes) box.checked = person.permissions.includes(box.value);
			const details = options.querySelector('details');
			if (details) details.open = recipients.length <= 1 && !form.querySelector('[data-specialist]');
			const sync = () => {
				if (service === 'webmaster') {
					options.hidden = options.disabled = role.value !== 'partial';
					return;
				}
				options.hidden = options.disabled = !role.value || role.value === 'owner';
				row.querySelector<HTMLElement>('[data-owner]')!.hidden = role.value !== 'owner';
				const selected = options.querySelectorAll(':checked').length;
				options.querySelector('summary span')!.textContent = selected ? ' (' + selected + ')' : '';
			};
			sync();
			row.addEventListener('input', event => {
				if (event.target === role) for (const box of boxes) box.checked = false;
				sync();
			});
		}
	});

	return () => {
		const entries = rows();
		const source = new URLSearchParams();
		for (const field of fields) source.set(field.name, field.value);
		const invitations = entries.map(row => ({
			email: row.querySelector('input')!.value,
			role: row.querySelector('select')!.value,
			permissions: Array.from(row.querySelectorAll<HTMLInputElement>('input:checked'), box => box.value),
		}));
		const result = service === 'mytracker' ? prepareMyTracker(source.get('account'), invitations)
			: service === 'metrika' ? prepareShare(source, invitations) : parseWebmaster(source, invitations);
		for (const field of fields) field.setCustomValidity(result.errors.get(field.name) ?? '');
		entries.forEach((row, i) => {
			const email = row.querySelector('input')!;
			const suffix = i ? String(i + 1) : '';
			const error = result.errors.get('email' + suffix) ?? '';
			email.setCustomValidity(error);
			row.querySelector('select')!.setCustomValidity(result.errors.get('access' + suffix) ?? '');
			row.querySelector<HTMLInputElement>('[name=section]')?.setCustomValidity(result.errors.get('section' + suffix) ?? '');
			const message = row.querySelector<HTMLElement>('.address-error')!;
			message.hidden = !error || !email.value || email.validity.typeMismatch;
			message.textContent = message.hidden ? '' : error;
		});
		return result;
	};
}

function setupTimewebShare(form: HTMLFormElement, query: URLSearchParams, updateLink: () => void) {
	const {params, users, errors} = parseTimeweb(query);
	const fields = form.querySelectorAll<HTMLInputElement | HTMLSelectElement>(':scope > .fields > label [name]');
	for (const field of fields) field.value = params.get(field.name) ?? '';
	const rows = setupRows<TimewebUser>(form, 'timeweb', errors.size ? [] : users, updateLink, (row, person) => {
		row.querySelector<HTMLInputElement>('[name=suffix]')!.value = person?.suffix ?? '';
		row.querySelector<HTMLInputElement>('[name=comment]')!.value = person?.comment ?? '';
		for (const box of row.querySelectorAll<HTMLInputElement>('[name=permission]')) {
			box.checked = person?.permissions.includes(box.value) ?? false;
		}
		for (const group of row.querySelectorAll<HTMLElement>('[data-grant]')) {
			const key = group.dataset.grant as Section;
			const enabled = group.querySelector('input')!;
			const options = group.querySelector('fieldset');
			if (!options) continue;
			const limit = options.querySelector<HTMLInputElement>('[data-limit]');
			const input = options.querySelector<HTMLInputElement>('.resource input');
			if (limit && input && person && hasScope(key)) {
				limit.checked = !!person.limits[key];
				input.value = person.limits[key]?.join(', ') ?? '';
			}
			const sync = () => {
				options.disabled = options.hidden = !enabled.checked;
				if (limit && input) input.disabled = input.parentElement!.hidden = !limit.checked;
			};
			group.addEventListener('input', sync);
			sync();
		}
	});

	return () => {
		const entries = rows();
		const source = new URLSearchParams();
		for (const field of fields) if (field.value) source.set(field.name, field.value);
		const result = parseTimeweb(source, entries.map(row => {
			const value = (name: string) => row.querySelector<HTMLInputElement>('[name=' + name + ']')!.value;
			const limits: TimewebUser['limits'] = {};
			for (const input of row.querySelectorAll<HTMLInputElement>('.resource input:enabled')) {
				limits[input.name as keyof typeof limits] = input.value.split(',');
			}
			const checked = row.querySelectorAll<HTMLInputElement>('[name=permission]:enabled:checked');
			return {suffix: value('suffix'), comment: value('comment'), permissions: Array.from(checked, box => box.value), limits};
		}));
		const message = form.querySelector<HTMLElement>('[data-link-error]')!;
		message.textContent = result.errors.get('link') ?? '';
		message.hidden = !message.textContent;
		for (const field of fields) field.setCustomValidity(result.errors.get(field.name) ?? '');
		entries.forEach((row, i) => {
			const notice = row.querySelector<HTMLElement>('[data-user-error]')!;
			notice.textContent = '';
			for (const field of row.querySelectorAll<HTMLInputElement>('[name]')) {
				const error = result.errors.get(i + '.' + field.name) ?? '';
				field.setCustomValidity(error);
				if (!notice.textContent && error && (field.value || field.type === 'checkbox')) notice.textContent = error;
			}
			notice.hidden = !notice.textContent;
		});
		return result;
	};
}
