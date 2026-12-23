import {background, show, tableRow, text, type Value} from './handoff-screenshots';
import {myTrackerRoles, type MyTrackerPermission, type MyTrackerRecipient} from './mytracker-access';

// Top edge of each checkbox on the invitation form. The edit form omits the language row.
const checkTop: Record<MyTrackerPermission, number> = {
	manage: 425, raw: 460, segments: 495, funnels: 530, paths: 565, protocol: 657,
};

export type InvitationExample = {person: MyTrackerRecipient; invite: HTMLElement; existing: HTMLElement};

export function personalizeMyTracker(examples: InvitationExample[], account: string | null) {
	const title = account ? `<rect x="151" y="21" width="590" height="40" fill="white"/>
		<g font-weight="bold">${text(account, 154, 50, 580, 30, '#333')}</g>` : '';
	const captures = new Map<string, Promise<string>>();

	async function shot(section: HTMLElement, overlay: string, values: Value[] = [], description = '', extraHeight = 0) {
		const figure = section.querySelector('figure')!;
		const image = figure.querySelector('img')!;
		const capture = captures.get(image.src) ?? background(image.src);
		captures.set(image.src, capture);
		const png = await capture;
		const alt = (account ? 'Аккаунт «' + account + '». ' : '') + image.alt + description;
		show(figure, values, {png, overlay, alt, extraHeight});
		if (extraHeight) {
			// Only the arrow at the last role moves. Keep the tab arrow above the table.
			const tab = figure.querySelector('[data-arrow="1"]')!;
			tab.setAttribute('transform', `translate(0 ${-extraHeight}) ` + tab.getAttribute('transform'));
		}
	}

	function form(section: HTMLElement, {email, role, permissions}: MyTrackerRecipient, editing: boolean) {
		if (role !== 'view') {
			const template = section.querySelector<HTMLTemplateElement>(`template[data-role="${role}"]`)!;
			section.querySelector('figure')!.replaceWith(document.importNode(template.content, true));
		}
		const box: Value['box'] = editing ? [26, 183, 682, 34] : [39, 188, 379, 36];
		const [x, y, w, h] = box;
		let overlay = title + `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="white"/>
			${text(email, x, y + h / 2 + 5, w, 15, '#333')}`;
		for (const key of permissions) {
			const top = checkTop[key] - (editing ? 51 : 0);
			overlay += `<g transform="translate(26 ${top})"><rect width="14" height="14" rx="2" fill="#00abf2"/>
				<path d="M3.3 7l2.5 2.5 4.7-5" fill="none" stroke="white" stroke-width="2"/></g>`;
		}
		return shot(section, overlay, [{value: email, box}], ' Почта — ' + email + '.');
	}

	const shots = [];
	if (account) {
		shots.push(shot(document.getElementById('account')!, `<rect x="26" y="204" width="285" height="28" fill="#f8f8f8"/>
			${text(account, 26, 223, 284, 15, '#333')}`));
		shots.push(shot(document.getElementById('users')!, title));
	}

	const height = 56;
	const values: Value[] = [];
	// Mask the original footer under the repeated table rows.
	let rows = title + '<rect y="371" width="820" height="148" fill="white"/>';
	let summary = '';
	for (const [index, {person, invite, existing}] of examples.entries()) {
		const {email, role} = person;
		const current = role === 'view' ? myTrackerRoles.manager : myTrackerRoles.view;
		shots.push(form(invite, person, false));
		shots.push(form(existing.querySelector<HTMLElement>('[data-edit]')!, person, true));
		shots.push(shot(existing, title + userRow(email, current, 0), [emailArea(email, 0)], ` ${email} — «${current}».`));

		const offset = index * height;
		rows += tableRow(371, height, index, examples.length) + userRow(email, myTrackerRoles[role], offset);
		values.push(emailArea(email, offset));
		summary += ` ${email} — «${myTrackerRoles[role]}».`;
	}
	shots.push(shot(document.getElementById('result')!, rows, values, summary, (examples.length - 1) * height));
	return Promise.allSettled(shots);
}

function emailArea(value: string, offset: number): Value {
	return {value, box: [193, 381 + offset, 278, 36]};
}

function userRow(email: string, role: string, offset: number) {
	return `<rect x="193" y="${381 + offset}" width="426" height="36" fill="#f8f8f8"/>
		${text(email, 193, 404 + offset, 278, 15, '#333')}
		${text(role, 479, 404 + offset, 140, 15, '#333')}`;
}
