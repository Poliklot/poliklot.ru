import {background, show, text, type Value} from './handoff-screenshots';

function label(value: string, x: number, y: number, width: number, fill = 'white', color = '#181c22', size = 14) {
	return `<rect x="${x - 1}" y="${y - 16}" width="${width}" height="21" fill="${fill}"/>` +
		text(value, x, y, width, size, color);
}

async function personalize(figure: HTMLElement, overlay: string, values: Value[], alt: string) {
	const image = figure.querySelector('img')!;
	figure.style.visibility = 'hidden';
	try {
		const png = await background(image.src);
		show(figure, values, {png, overlay, alt: image.alt + ' ' + alt});
		figure.style.removeProperty('visibility');
	} catch {
		figure.remove();
	}
}

export function personalizeCaptcha(name: string, host: string) {
	const form = document.querySelector<HTMLElement>('#settings figure')!;
	const [list, keys] = document.querySelectorAll<HTMLElement>('#overview figure');
	const values: Value[] = [{value: name, box: [293, 166, 539, 36]}];
	if (host) values.push({value: host, box: [293, 254, 505, 36]});
	const site = host || 'example.ru';
	const alt = name + ', ' + site + '.';
	return Promise.all([
		personalize(form, label(name, 305, 189, 516) + label(site, 305, 277, 482), values, alt),
		personalize(list, label(name, 90, 259, 274, 'white', '#3874db') + label(site, 383, 259, 245), [], alt),
		personalize(keys, label(name, 484, 29, 285, 'white', '#181c22', 13) +
			label(name, 70, 86, 165, '#f7f8fa') + label(name, 543, 175, 380) + label(site, 543, 283, 380), [], alt),
	]);
}
