import {copyValue} from './handoff-copy';
import {plans, options, scopes, suboptions, hasScope, sections, sectionKeys, type parseTimeweb, type Plan, type TimewebUser} from './timeweb-access';
import {arrows, accountScreen, formScreens, settingsScreen, tabOrder, userTable, type Setting} from './timeweb-screenshots';

function setPlan(plan: Plan) {
	const panel = document.querySelector<HTMLDetailsElement>('#plan')!;
	const figure = panel.querySelector('figure')!;
	const link = figure.querySelector('a')!;
	const image = figure.querySelector('img')!;
	const source = figure.querySelector('source')!;
	const position = Object.keys(plans).indexOf(plan);
	const business = position >= 3;
	const height = business ? 560 : 556;
	const title = plans[plan];
	for (const label of panel.querySelectorAll('[data-plan]')) label.textContent = title;
	document.querySelector('#tariffs')!.setAttribute('href',
		'https://timeweb.com/ru/services/hosting/?type=' + (business ? 'premium' : 'classic') + '&scrollToTariffs=true');
	image.alt = 'Тариф «' + title + '» и кнопка «Начать бесплатно».';
	link.setAttribute('aria-label', 'Увеличить скриншот. ' + image.alt);
	source.srcset = JSON.parse(panel.dataset.cards!)[plan];
	link.href = image.src = JSON.parse(panel.dataset.groups!)[Number(business)];
	image.height = height * 3;
	link.dataset.pswpHeight = String(image.height);
	const mobile = matchMedia(source.media);
	const pointToPlan = () => {
		const x = mobile.matches ? 0 : 12 + position % 3 * 460;
		const y = mobile.matches ? 0 : business ? 58 : 54;
		figure.querySelector('svg')!.setAttribute('viewBox', mobile.matches ? '0 0 440 490' : '0 0 1384 ' + height);
		arrows(figure, [
			[x + 218, y + 39, x + (plan === 'millennium' ? 152 : plan === 'premium' ? 130 : 114), y + 39],
			[x + 407, y + 169, x + 387, y + 272],
		]);
	};
	pointToPlan();
	mobile.addEventListener('change', pointToPlan);
	if (location.hash === '#plan') panel.open = true;
}

function renderSettings(container: HTMLElement, user: TimewebUser) {
	const sample = container.querySelector('figure')!;
	container.replaceChildren();
	for (const key of tabOrder) {
		if (!user.permissions.includes(key)) continue;
		const settings = suboptions(key);
		const rows: Setting[] = settings.map(option => ({
			label: options[option][1], on: user.permissions.includes(option),
		}));
		if (key === 'support') {
			rows[0] = {label: 'Доступ только к собственным обращениям', on: !user.permissions.includes('allTickets')};
		}
		if (hasScope(key)) {
			const resources = user.limits[key];
			rows.push({label: scopes[key][0], on: !!resources, resources});
		}
		if (!rows.some(row => row.on) && key !== 'support') continue;
		const section = document.createElement('div');
		section.id = key === 'sites' ? 'logs' : key;
		const heading = document.createElement('p');
		const title = document.createElement('strong');
		title.textContent = '«' + sections[key] + '»';
		heading.append(title, '. ');
		if (key === 'support') {
			heading.append(rows[0].on ? 'Включите «Доступ только к собственным обращениям».' :
				'Оставьте ограничение выключенным. Специалист увидит всю переписку.');
		} else {
			const actions = settings.filter(option => user.permissions.includes(option)).map(option => options[option][2]);
			if (actions.length) heading.append('Разрешите ' + new Intl.ListFormat('ru').format(actions) + '. ');
		}
		const resources = rows.at(-1)?.resources;
		if (resources) {
			if (key === 'ftp') {
				heading.append('Ограничьте доступ каталогом ', copyValue(resources[0], 'каталог'), '.');
			} else {
				heading.append('Откройте доступ только к ' + resources.map(value => '«' + value + '»').join(', ') +
					(resources.length > 1 ? '. После каждого выбора нажмите «Добавить».' : '. Нажмите «Добавить».'));
			}
		}
		const figure = sample.cloneNode(true) as HTMLElement;
		settingsScreen(figure, user, key, rows);
		section.append(heading, figure);
		container.append(section);
	}
}

function fillSteps(root: HTMLElement, user: TimewebUser, owner: string) {
	if (owner) root.querySelector('#prefix')!.textContent = '(' + owner + '_)';
	root.querySelector('#suffix')!.replaceChildren(copyValue(user.suffix, 'окончание логина'));
	if (user.comment) {
		const comment = root.querySelector<HTMLElement>('#comment')!;
		comment.hidden = false;
		comment.querySelector('span')!.replaceChildren(copyValue(user.comment, 'комментарий'));
	}
	const keys = sectionKeys.filter(key => user.permissions.includes(key));
	root.querySelector('ol')!.replaceChildren(...keys.map(key => {
		const li = document.createElement('li');
		li.dataset.permission = key;
		li.textContent = sections[key];
		if (key === 'domains') li.append(' — включая перенос и удаление');
		if (key === 'finance') li.append(' — доступ к балансу');
		return li;
	}));
	root.querySelector<HTMLElement>('#remaining')!.hidden = keys.length === sectionKeys.length;
	const details = root.querySelector<HTMLElement>('#details')!;
	renderSettings(details, user);
	const hasSettings = details.childElementCount > 0;
	root.querySelector<HTMLElement>('#return-tab')!.hidden = !hasSettings;
	void formScreens(root, user, (owner || 'site123') + '_' + user.suffix, hasSettings);
}

export function renderGuide({params, plan, users, owner}: ReturnType<typeof parseTimeweb>) {
	const domain = params.get('domain');
	if (domain) document.querySelector('[data-domain]')!.textContent = ' ' + domain;
	setPlan(plan);
	if (owner) {
		document.querySelector('#panel p')!.replaceChildren('Введите логин ', copyValue(owner, 'логин владельца'), ' и свой пароль.');
		void accountScreen(owner);
	}
	void userTable(users, owner || 'site123');

	const people = document.querySelector<HTMLElement>('#people')!;
	const template = document.querySelector<HTMLElement>('#steps')!;
	let current = template;
	const name = (user: TimewebUser) => user.comment ? user.comment + ' · ' + user.suffix : user.suffix;
	const buttons = users.map((user, i) => {
		const button = document.createElement('button');
		button.type = 'button';
		button.textContent = (i + 1) + '. ' + name(user);
		button.addEventListener('click', () => select(i));
		return button;
	});
	if (users.length > 1) {
		people.append(...buttons);
		people.hidden = false;
	}

	function select(i: number) {
		buttons.forEach((button, j) => button.setAttribute('aria-pressed', String(i === j)));
		for (const link of current.querySelectorAll<HTMLAnchorElement>('a[href^="blob:"]')) URL.revokeObjectURL(link.href);
		const steps = template.cloneNode(true) as HTMLElement;
		current.replaceWith(steps);
		current = steps;
		fillSteps(steps, users[i], owner);
		if (users.length > 1) steps.querySelector('#rights-title')!.textContent = 'Права для ' + users[i].suffix;
		const next = steps.querySelector<HTMLButtonElement>('#next-person')!;
		if (i + 1 < users.length) {
			next.textContent = 'Далее — ' + name(users[i + 1]) + ' →';
			next.hidden = false;
			next.addEventListener('click', () => {
				select(i + 1);
				buttons[i + 1].focus({preventScroll: true});
				people.scrollIntoView({block: 'start'});
			});
		}
	}
	select(0);
}
