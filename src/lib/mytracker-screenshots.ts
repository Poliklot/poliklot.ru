import {background, show, text, type Value} from './handoff-screenshots';
import {myTrackerRoles, type MyTrackerPermission, type MyTrackerRole} from './mytracker-access';

// Top edge of each checkbox on the invitation form. The edit form omits the language row.
const checkTop: Record<MyTrackerPermission, number> = {
	manage: 425, raw: 460, segments: 495, funnels: 530, paths: 565, protocol: 657,
};

export function personalizeMyTracker(email: string, account: string | null, role: MyTrackerRole, permissions: MyTrackerPermission[]) {
	const title = account ? `<rect x="151" y="21" width="590" height="40" fill="white"/>
		<g font-weight="bold">${text(account, 154, 50, 580, 30, '#333')}</g>` : '';
	const row = account ? `<rect x="26" y="204" width="285" height="28" fill="#f8f8f8"/>
		${text(account, 26, 223, 284, 15, '#333')}` : '';

	async function shot(id: string, box?: Value['box']) {
		let overlay = id === 'account' ? row : title;
		if (!overlay && !box) return;
		const section = document.getElementById(id)!;
		const form = id === 'invite' || id === 'edit';
		if (form && role !== 'view') {
			const template = section.querySelector<HTMLTemplateElement>(`template[data-role="${role}"]`)!;
			section.querySelector('figure')!.replaceWith(document.importNode(template.content, true));
		}
		const figure = section.querySelector('figure')!;
		const image = figure.querySelector('img')!;
		const png = await background(image.src);
		const values: Value[] = [];
		let alt = image.alt;
		if (account) alt = 'Аккаунт «' + account + '». ' + alt;
		if (box) {
			const [x, y, w, h] = box;
			const fill = form ? 'white' : '#f8f8f8';
			overlay += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>
				${text(email, x, y + h / 2 + 5, w, 15, '#333')}`;
			values.push({value: email, box});
			alt += ' Почта — ' + email + '.';
			if (form) {
				for (const key of permissions) {
					const top = checkTop[key] - (id === 'edit' ? 51 : 0);
					overlay += `<g transform="translate(26 ${top})"><rect width="14" height="14" rx="2" fill="#00abf2"/>
						<path d="M3.3 7l2.5 2.5 4.7-5" fill="none" stroke="white" stroke-width="2"/></g>`;
				}
			} else {
				// Show a different starting role when demonstrating a change.
				const name = id === 'result' ? myTrackerRoles[role] : role === 'view' ? myTrackerRoles.manager : myTrackerRoles.view;
				overlay += `<rect x="477" y="381" width="142" height="36" fill="${fill}"/>${text(name, 479, 404, 140, 15, '#333')}`;
				alt += ' Роль — «' + name + '».';
			}
		}
		show(figure, values, {png, overlay, alt});
	}

	const user: Value['box'] = [193, 381, 278, 36];
	return Promise.allSettled([
		shot('account'), shot('users'), shot('invite', [39, 188, 379, 36]),
		shot('change', user), shot('edit', [26, 183, 682, 34]), shot('result', user),
	]);
}
