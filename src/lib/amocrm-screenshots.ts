import {personalize, text} from './handoff-screenshots';

function label(name: string, x: number, y: number, width: number, background: string, size = 15) {
	return `<rect x="${x - 1}" y="${y - size}" width="${width + 2}" height="${size + 4}" fill="${background}"/>` +
		'<g font-weight="bold">' + text(name, x, y, width, size, '#2c3038') + '</g>';
}

export function personalizeAmo(name: string) {
	const prompt = document.querySelector<HTMLElement>('#approval figure');
	const title = '«' + name + '»';
	if (prompt) return personalize(prompt, label(title, 189, 182, 407, '#f2f4f6'), [], title);
	const [market, keys] = document.querySelectorAll<HTMLElement>('#existing figure');
	return Promise.all([
		personalize(market, label(name, 382, 177, 253, 'white'), [{value: name, box: [379, 151, 257, 32]}], title),
		personalize(keys, label(name, 43, 216, 222, '#f5f5f5', 18), [], title),
	]);
}
