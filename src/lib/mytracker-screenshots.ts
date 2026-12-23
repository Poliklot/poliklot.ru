import {background, show, text, type Value} from './handoff-screenshots';

export function personalizeMyTracker(email: string, account: string | null) {
	const title = account ? `<rect x="151" y="21" width="590" height="40" fill="white"/>
		<g font-weight="bold">${text(account, 154, 50, 580, 30, '#333')}</g>` : '';
	const row = account ? `<rect x="26" y="204" width="285" height="28" fill="#f8f8f8"/>
		${text(account, 26, 223, 284, 15, '#333')}` : '';

	async function shot(id: string, box?: Value['box']) {
		let overlay = id === 'account' ? row : title;
		if (!overlay && !box) return;
		const figure = document.querySelector<HTMLElement>('#' + id + ' figure')!;
		const image = figure.querySelector('img')!;
		const png = await background(image.src);
		const values: Value[] = [];
		let alt = image.alt;
		if (account) alt = 'Аккаунт «' + account + '». ' + alt;
		if (box) {
			const [x, y, w, h] = box;
			const fill = id === 'invite' || id === 'edit' ? 'white' : '#f8f8f8';
			overlay += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>
				${text(email, x, y + h / 2 + 5, w, 15, '#333')}`;
			values.push({value: email, box});
			alt += ' Почта — ' + email + '.';
		}
		show(figure, values, {png, overlay, alt});
	}

	const user: Value['box'] = [193, 381, 278, 36];
	return Promise.allSettled([
		shot('account'), shot('users'), shot('invite', [39, 188, 379, 36]),
		shot('change', user), shot('edit', [26, 183, 682, 34]), shot('result', user),
	]);
}
