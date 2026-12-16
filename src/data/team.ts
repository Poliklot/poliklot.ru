import type {Locale} from './site';

const roles = {
	analysis: {ru: 'Анализ', en: 'Analysis'},
	design: {ru: 'Дизайн', en: 'Design'},
	ui: {ru: 'Вёрстка', en: 'Frontend'},
	api: {ru: 'Бэкенд', en: 'Backend'},
	code: {ru: 'Разработка', en: 'Coding'},
	review: {ru: 'Ревью', en: 'Review'},
	qa: {ru: 'Тесты', en: 'Testing'},
};

const routes = {
	web: ['design', 'ui', 'qa'],
	service: ['analysis', 'api', 'review'],
	check: ['analysis', 'code', 'qa'],
} as const;

// Example work, with no customer or repository data.
type Story = [title: string, first: string, second: string, check: string];
const examples: [keyof typeof routes, Story, Story][] = [
	['web',
		['Корзина', 'Упростила форму', 'Собрала корзину', 'Проверила скидки'],
		['Cart', 'Simplified the form', 'Built the cart', 'Tested discounts']],
	['service',
		['Оплата', 'Нашла двойное списание', 'Убрала повтор', 'Проверила возврат'],
		['Payment', 'Found a double charge', 'Blocked duplicates', 'Verified refunds']],
	['check',
		['Поиск', 'Нашла пропуски', 'Учла опечатки', 'Проверила выдачу'],
		['Search', 'Found missing hits', 'Handled typos', 'Checked results']],
	['web',
		['Каталог', 'Нарисовала сетку', 'Собрала карточки', 'Проверила на телефоне'],
		['Catalog', 'Designed the grid', 'Built product cards', 'Tested on mobile']],
	['service',
		['Чеки', 'Нашла сбой кассы', 'Вернула отправку', 'Сверила суммы'],
		['Receipts', 'Found a till error', 'Restored delivery', 'Verified totals']],
	['check',
		['Уведомления', 'Нашла задержку', 'Разгрузила очередь', 'Замерила доставку'],
		['Alerts', 'Traced the delay', 'Cleared the queue', 'Timed delivery']],
	['web',
		['Фильтры', 'Разбила по группам', 'Добавила сброс', 'Проверила выбор'],
		['Filters', 'Grouped the options', 'Added a reset', 'Tested selections']],
	['service',
		['Импорт', 'Сверила поля', 'Отсеяла дубли', 'Сверила строки'],
		['Import', 'Mapped the fields', 'Removed duplicates', 'Verified row counts']],
	['check',
		['Авторизация', 'Нашла сбой входа', 'Исправила сессии', 'Проверила вход'],
		['Sign-in', 'Traced login errors', 'Fixed sessions', 'Retested sign-in']],
	['web',
		['Профиль', 'Упростила настройки', 'Собрала форму', 'Проверила сохранение'],
		['Profile', 'Simplified settings', 'Built the form', 'Tested saving']],
	['service',
		['Доставка', 'Сверила тарифы', 'Учла вес заказа', 'Проверила расчёт'],
		['Delivery', 'Compared rates', 'Added weight rules', 'Verified pricing']],
	['check',
		['Экспорт PDF', 'Нашла разрыв строк', 'Исправила переносы', 'Проверила печать'],
		['PDF export', 'Found split rows', 'Fixed page breaks', 'Tested printing']],
	['web',
		['Заказы', 'Выделила статусы', 'Собрала историю', 'Проверила сортировку'],
		['Orders', 'Designed status tags', 'Built the timeline', 'Tested sorting']],
	['service',
		['Возвраты', 'Сверила правила', 'Учла частичный возврат', 'Сверила остаток'],
		['Refunds', 'Checked the rules', 'Added partial refunds', 'Verified the balance']],
	['check',
		['Кэш', 'Нашла старые цены', 'Обновила кэш', 'Сверила цены'],
		['Cache', 'Found stale prices', 'Refreshed the cache', 'Verified prices']],
	['web',
		['Кабинет', 'Упростила меню', 'Собрала навигацию', 'Проверила переходы'],
		['Dashboard', 'Simplified the menu', 'Built navigation', 'Tested links']],
	['service',
		['Синхронизация', 'Нашла расхождение', 'Исправила обмен', 'Сверила данные'],
		['Sync', 'Found a mismatch', 'Fixed the sync', 'Compared records']],
	['check',
		['Отчёты', 'Нашла ошибку в датах', 'Учла часовой пояс', 'Сверила итоги'],
		['Reports', 'Found a date error', 'Fixed time zones', 'Verified totals']],
	['web',
		['Мобильное меню', 'Нарисовала меню', 'Добавила свайп', 'Проверила жесты'],
		['Mobile menu', 'Designed the menu', 'Added swiping', 'Tested gestures']],
	['service',
		['Платежи', 'Нашла таймаут', 'Добавила повторы', 'Проверила лимит'],
		['Billing', 'Traced a timeout', 'Added retries', 'Checked retry limits']],
];

export function teamJobs(locale: Locale) {
	return examples.map(([route, ru, en]) => {
		const [title, ...replies] = locale === 'ru' ? ru : en;
		return {title, replies, stages: routes[route].map(role => roles[role][locale])};
	});
}
