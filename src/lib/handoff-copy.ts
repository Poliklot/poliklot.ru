const template = document.querySelector<HTMLTemplateElement>('#copy-value')!;
const copyStatus = document.querySelector('.copy-status')!;

let timer: number;
async function copy(value: string) {
	try {
		await navigator.clipboard.writeText(value);
		window.clearTimeout(timer);
		copyStatus.textContent = `Скопировано — ${value}`;
		timer = window.setTimeout(() => { copyStatus.textContent = ''; }, 2000);
	} catch {
		window.prompt('Скопируйте значение', value);
	}
}

export function copyValue(value: string, label = 'значение') {
	const button = template.content.firstElementChild!.cloneNode(true) as HTMLButtonElement;
	button.querySelector('span')!.textContent = value;
	button.title = `Скопировать ${label}`;
	button.setAttribute('aria-label', `${button.title} ${value}`);
	button.addEventListener('click', () => copy(value));
	return button;
}

document.addEventListener('click', event => {
	const button = (event.target as Element).closest<HTMLElement>('[data-shot-copy]');
	if (button?.dataset.shotCopy) void copy(button.dataset.shotCopy);
});

// Keep each copyable value beside its own role, even if the image fails to load.
export function recipientLabel(value: string, label: string, role: string, sections: string[] = []) {
	const block = document.createElement('div');
	block.className = 'recipient-label';
	block.append(copyValue(value, label));
	if (role) {
		const title = document.createElement('strong');
		title.textContent = '«' + role + '»';
		block.append(title);
	}
	if (sections.length) {
		const list = document.createElement('ul');
		for (const section of sections) {
			const item = document.createElement('li');
			item.textContent = section;
			list.append(item);
		}
		block.append(list);
	}
	return block;
}
