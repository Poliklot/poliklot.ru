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
