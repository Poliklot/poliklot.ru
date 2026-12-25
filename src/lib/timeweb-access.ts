import {isDomain} from './yandex-accounts.ts';

export const timewebKeys = ['domain', 'suffix', 'permission', 'user', 'plan', 'owner'];
export const plans = {
	optimo: {title: 'Optimo', group: 'classic', column: 0},
	century: {title: 'Century', group: 'classic', column: 1},
	millennium: {title: 'Millennium', group: 'classic', column: 2},
	one: {title: '1Сайт', group: 'bitrix', column: 0},
	eterno: {title: 'Eterno', group: 'bitrix', column: 1},
	premium: {title: 'Premium', group: 'bitrix', column: 2},
} as const;
export type Plan = keyof typeof plans;

export function tariffUrl(plan: Plan) {
	const partner = '123235';
	return plans[plan].group === 'bitrix'
		? `https://timeweb.com/ru/services/cms/bitrix/?i=${partner}#tariffs`
		: `https://timeweb.com/ru/services/hosting/?i=${partner}&type=classic&scrollToTariffs=true`;
}

export const sections = {
	ftp: 'Доступ к файлам по FTP', sites: 'Работа с сайтами',
	support: 'Обратная связь', db: 'Базы данных',
	mail: 'Почтовый менеджер', finance: 'Финансы и документы',
	domains: 'Домены, поддомены', cron: 'Crontab',
};
export type Section = keyof typeof sections;
export const sectionKeys = Object.keys(sections) as Section[];
export const options = {
	cms: ['sites', 'Разрешить установку CMS из Панели Управления', 'установку CMS'],
	logs: ['sites', 'Доступ к управлению логами', 'управление логами'],
	dns: ['domains', 'Разрешить управление DNS для доменов', 'управление DNS'],
	allTickets: ['support', 'Доступ ко всем обращениям', 'все обращения'],
	payment: ['finance', 'Доступ к оплате услуг', 'оплату услуг'],
	documents: ['finance', 'Доступ к документам для бухгалтерии', 'документы для бухгалтерии'],
	history: ['finance', 'Доступ к движениям по счёту', 'движения по счёту'],
	deferred: ['finance', 'Возможность активировать отложенный платёж', 'отложенный платёж'],
	extras: ['finance', 'Доступ в раздел «Дополнительные услуги»', 'раздел «Дополнительные услуги»'],
} as const;
export type Option = keyof typeof options;
const optionKeys = Object.keys(options) as Option[];
export const suboptions = (section: Section) => optionKeys.filter(key => options[key][0] === section);
export const scopes = {
	ftp: ['Ограничить доступ директорией', 'Каталог FTP', 'shop/public_html'],
	sites: ['Предоставить доступ только к указанным сайтам', 'Каталоги сайтов', '/shop, /blog'],
	db: ['Предоставить доступ только к указанным базам данных', 'Базы данных', 'shop_db, blog_db'],
	mail: ['Предоставить доступ только к указанным доменам', 'Домены почты', 'example.ru, mail.example.ru'],
	domains: ['Предоставить доступ только к указанным доменам', 'Домены', 'example.ru, example.org'],
} as const;
export type Scope = keyof typeof scopes;
export const hasScope = (key: Section): key is Scope => Object.hasOwn(scopes, key);
export type TimewebUser = {
	suffix: string;
	comment: string;
	permissions: string[];
	limits: Partial<Record<Scope, string[]>>;
};
export const timewebDefaults = ['ftp', 'sites', 'support', 'db', 'cron', 'logs'];

function validResource(key: Scope, value: string) {
	if (key === 'mail' || key === 'domains') return isDomain(value);
	if (key === 'db') return /^[\p{L}\d_.-]{1,64}$/u.test(value);
	return value.length <= 255 && value.replace(/^\/|\/$/g, '').split('/').every(part =>
		/^[\p{L}\d_. -]+$/u.test(part) && !/^\.+$/.test(part.trim()) && part === part.trim());
}

// Each repeated user parameter is one complete grant. Never drop a malformed limit.
function readUser(value: string): TimewebUser | undefined {
	try {
		const tuple = JSON.parse(value);
		if (!Array.isArray(tuple) || tuple.length !== 4) return;
		const [suffix, comment, permissions, limits] = tuple;
		if (typeof suffix !== 'string' || typeof comment !== 'string' ||
			!Array.isArray(permissions) || !permissions.every(key => typeof key === 'string') ||
			!limits || typeof limits !== 'object' || Array.isArray(limits) ||
			!Object.entries(limits).every(([key, list]) => Object.hasOwn(scopes, key) &&
				Array.isArray(list) && list.every(v => typeof v === 'string'))) return;
		return {suffix, comment, permissions, limits};
	} catch { return; }
}

export function parseTimeweb(source: URLSearchParams, rows?: TimewebUser[]) {
	const params = new URLSearchParams();
	const errors = new Map<string, string>();
	const raw = source.get('domain')?.trim() ?? '';
	const domain = raw.replace(/^https?:\/\//i, '').split(/[/?#]/)[0].toLowerCase();
	if (source.getAll('domain').length > 1 || (raw && !isDomain(domain))) {
		errors.set('domain', 'Укажите домен сайта, например example.ru.');
	} else if (domain) params.set('domain', domain);

	const plan = source.get('plan') as Plan | null;
	if (plan !== null) {
		if (source.getAll('plan').length > 1 || !Object.hasOwn(plans, plan)) errors.set('plan', 'Выберите тариф.');
		else params.set('plan', plan);
	}

	const owner = source.get('owner')?.trim().toLowerCase() ?? '';
	if (source.getAll('owner').length > 1 || (owner && !/^[a-z0-9][a-z0-9_-]{0,13}$/.test(owner))) {
		errors.set('owner', 'Проверьте логин владельца.');
	} else if (owner) params.set('owner', owner);

	const legacy = !rows && !source.has('user');
	const oldRights = source.has('permission') ? source.getAll('permission') : timewebDefaults;
	if (!legacy && (source.has('permission') || source.has('suffix'))) errors.set('link', 'Проверьте ссылку.');
	if (legacy && oldRights.some(key => !timewebDefaults.includes(key))) errors.set('permission', 'Проверьте права.');
	if (source.getAll('suffix').length > 1) errors.set('suffix', 'Проверьте логин.');
	const entries = rows ?? (legacy ? [{
		suffix: source.get('suffix') ?? 'dev', comment: '', permissions: oldRights, limits: {},
	}] : source.getAll('user').map(readUser));
	const users: TimewebUser[] = [];
	const seen = new Set<string>();
	if (!entries.length) errors.set('link', 'Добавьте специалиста.');

	entries.forEach((entry, i) => {
		if (!entry) {
			errors.set('link', 'Проверьте ссылку.');
			return;
		}
		const error = (key: string, message: string) => errors.set(legacy ? key : i + '.' + key, message);
		const suffix = entry.suffix.trim().toLowerCase();
		const comment = entry.comment.trim();
		const max = owner ? 15 - owner.length : 8;
		if (!/^[a-z][a-z0-9]*$/.test(suffix) || suffix.length > max) {
			error('suffix', 'Латинские буквы и цифры, до ' + max + ' символов. Начните с буквы.');
		} else if (seen.has(suffix)) error('suffix', 'Такой логин уже есть.');
		seen.add(suffix);
		if (comment.length > 60 || /[\p{C}<>]/u.test(comment)) error('comment', 'Проверьте имя специалиста.');
		const selected = new Set(entry.permissions);
		const permissions = [...sectionKeys, ...optionKeys].filter(key => selected.has(key));
		if (!permissions.length || permissions.length !== selected.size ||
			optionKeys.some(key => selected.has(key) && !selected.has(options[key][0]))) {
			error('permission', 'Выберите раздел и проверьте его настройки.');
		}
		const limits: TimewebUser['limits'] = {};
		for (const [name, values] of Object.entries(entry.limits)) {
			const key = name as Scope;
			const list = values.map(value => value.trim());
			if (!Object.hasOwn(scopes, key) || !selected.has(key) || !list.length ||
				(key === 'ftp' && list.length !== 1) || list.some(value => !validResource(key, value))) {
				error(name, 'Укажите ' + (key === 'ftp' ? 'один каталог.' : 'значения через запятую.'));
			} else limits[key] = [...new Set(list)];
		}
		users.push({suffix, comment, permissions, limits});
	});
	if (!errors.size) {
		if (legacy) {
			params.set('suffix', users[0].suffix);
			for (const key of users[0].permissions) params.append('permission', key);
		} else {
			for (const user of users) params.append('user', JSON.stringify([user.suffix, user.comment, user.permissions, user.limits]));
		}
		if (params.toString().length > 7600) errors.set('link', 'Ссылка слишком длинная. Разделите специалистов на две ссылки.');
	}
	return {params, errors, users, owner, plan};
}
