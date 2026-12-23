import type {Invitation} from './handoff-invitations';
import {guideParams, prepareShare} from './metrika-handoff';
import {prepareMyTracker, readMyTrackerLink} from './mytracker-access';
import {parseWebmaster} from './webmaster-access';
import {yandexRecipients} from './yandex-accounts';

function readLink(service: string, query: URLSearchParams) {
	if (service === 'mytracker') return readMyTrackerLink(query);
	const params = service === 'metrika' ? guideParams(query) : parseWebmaster(query).params;
	return {params, recipients: yandexRecipients(params)};
}

export function setupShare(form: HTMLFormElement, service: string, query: URLSearchParams, updateLink: () => void) {
	const {params, recipients} = readLink(service, query);
	const fields = form.querySelectorAll<HTMLInputElement | HTMLSelectElement>(':scope > .fields > label [name]');
	for (const field of fields) field.value = params.get(field.name) ?? '';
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

	function add(person?: Invitation) {
		const row = template.cloneNode(true) as HTMLElement;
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
			if (details) details.open = recipients.length <= 1 && !list.childElementCount;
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
		row.querySelector('button')!.addEventListener('click', () => {
			const next = row.nextElementSibling ?? row.previousElementSibling;
			row.remove();
			numberRows();
			updateLink();
			next?.querySelector('input')?.focus();
		});
		list.append(row);
		return email;
	}

	if (recipients.length) recipients.forEach(add);
	else add();
	numberRows();
	addButton.addEventListener('click', () => {
		const email = add();
		numberRows();
		updateLink();
		email.focus();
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
