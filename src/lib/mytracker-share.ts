import {prepareMyTracker, readMyTrackerLink, type MyTrackerRecipient} from './mytracker-access';

export function setupMyTrackerShare(form: HTMLFormElement, query: URLSearchParams, updateLink: () => void) {
	const {params, recipients} = readMyTrackerLink(query);
	const account = form.querySelector<HTMLInputElement>('[name=account]')!;
	account.value = params.get('account') ?? '';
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
			const remove = row.querySelector('button')!;
			remove.hidden = all.length === 1;
			remove.setAttribute('aria-label', 'Удалить специалиста ' + (i + 1));
		});
	}

	function add(person?: MyTrackerRecipient) {
		const row = template.cloneNode(true) as HTMLElement;
		const email = row.querySelector('input')!;
		const role = row.querySelector('select')!;
		const options = row.querySelector('fieldset')!;
		const boxes = options.querySelectorAll('input');
		const details = options.querySelector('details')!;
		if (person) {
			email.value = person.email;
			role.value = person.role;
			for (const box of boxes) box.checked = person.permissions.some(key => key === box.value);
		}
		details.open = recipients.length <= 1 && !list.childElementCount;
		function sync() {
			options.hidden = options.disabled = !role.value || role.value === 'owner';
			row.querySelector<HTMLElement>('[data-owner]')!.hidden = role.value !== 'owner';
			const selected = options.querySelectorAll(':checked').length;
			options.querySelector('summary span')!.textContent = selected ? ' (' + selected + ')' : '';
		}
		sync();
		row.addEventListener('input', event => {
			if (event.target === role) for (const box of boxes) box.checked = false;
			sync();
		});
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
		const result = prepareMyTracker(account.value, entries.map(row => ({
			email: row.querySelector('input')!.value,
			role: row.querySelector('select')!.value,
			permissions: Array.from(row.querySelectorAll<HTMLInputElement>('input:checked'), box => box.value),
		})));
		account.setCustomValidity(result.errors.get('account') ?? '');
		entries.forEach((row, i) => {
			const email = row.querySelector('input')!;
			const suffix = i ? String(i + 1) : '';
			const error = result.errors.get('email' + suffix) ?? '';
			email.setCustomValidity(error);
			row.querySelector('select')!.setCustomValidity(result.errors.get('access' + suffix) ?? '');
			const message = row.querySelector<HTMLElement>('.address-error')!;
			message.hidden = !error || !email.value || email.validity.typeMismatch;
			message.textContent = message.hidden ? '' : error;
		});
		return result;
	};
}
