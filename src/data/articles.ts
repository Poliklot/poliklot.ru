interface Instruction {
	service: string;
	task: string;
}

export interface ArticleSummary {
	slug: string;
	instruction?: Instruction;
	publishedAt: string;
	publishedLabel: string;
	updatedAt?: string;
	title: string;
	description: string;
	shareImage: {src: string; alt: string};
}

const articles: readonly ArticleSummary[] = [
	{
		slug: 'ramex-access',
		instruction: {service: 'Ramex', task: 'Подключить заявки с сайта через API'},
		shareImage: {src: '/share/ramex-access-2026-12-v1.jpg', alt: 'Ramex. Подключение форм сайта к CRM через API.'},
		publishedAt: '2026-12-27',
		publishedLabel: '27 декабря 2026',
		title: 'Как подключить заявки с сайта к Ramex',
		description: 'Где в Ramex (Рамекс) найти документацию и ключ API для форм сайта, как передать их разработчику и проверить заявки в CRM.',
	},
	{
		slug: 'amocrm-access',
		instruction: {service: 'amoCRM', task: 'Направить заявки с сайта в воронку продаж'},
		shareImage: {src: '/share/amocrm-access-2026-12-v1.jpg', alt: 'amoCRM. Заявки с сайта в воронке продаж.'},
		publishedAt: '2026-12-27',
		publishedLabel: '27 декабря 2026',
		title: 'Как подключить заявки с сайта к amoCRM',
		description: 'Как выбрать воронку, этап и ответственного за заявки, выдать доступ интеграции и проверить первую сделку в amoCRM.',
	},
	{
		slug: 'yandex-smartcaptcha',
		instruction: {service: 'Yandex SmartCaptcha', task: 'Защитить формы сайта от спама'},
		shareImage: {src: '/share/yandex-smartcaptcha-2026-12-v1.jpg', alt: 'Yandex SmartCaptcha. Защита форм сайта от спама.'},
		publishedAt: '2026-12-25',
		publishedLabel: '25 декабря 2026',
		title: 'Как подключить Yandex SmartCaptcha к сайту',
		description: 'Как создать капчу в Yandex Cloud для своего домена, найти ключи клиента и сервера и безопасно передать их разработчику.',
	},
	{
		slug: 'timeweb-hosting-access',
		instruction: {service: 'Timeweb Хостинг', task: 'Выбрать тариф и выдать доступ к хостингу'},
		shareImage: {src: '/share/timeweb-hosting-access-2026-12-v2.jpg', alt: 'Timeweb. Доступ к хостингу для нескольких специалистов.'},
		publishedAt: '2026-12-25',
		publishedLabel: '25 декабря 2026',
		title: 'Как выдать доступ к хостингу Timeweb',
		description: 'Как выбрать тариф на timeweb.ru, добавить пользователей ПУ/FTP и настроить права для каждого. Тарифы «1Сайт», Optimo, Century, Millennium, Eterno и Premium.',
	},
	{
		slug: 'mytracker-access',
		instruction: {service: 'MyTracker', task: 'Пригласить специалистов и назначить роли'},
		shareImage: {src: '/share/mytracker-access-2026-12-v2.jpg', alt: 'MyTracker. Как пригласить специалиста, выбрать роль и настроить разрешения.'},
		publishedAt: '2026-12-23',
		publishedLabel: '23 декабря 2026',
		title: 'Как выдать доступ к MyTracker',
		description: 'Как пригласить специалиста в MyTracker, выбрать роль, настроить разрешения и изменить доступ существующего пользователя.',
	},
	{
		slug: 'yandex-webmaster-access',
		instruction: {service: 'Яндекс Вебмастер', task: 'Подтвердить права на сайт и выдать доступ'},
		shareImage: {src: '/share/yandex-webmaster-access-2026-12-v1.jpg', alt: 'Яндекс Вебмастер. Как выдать доступ к сайту и выбрать роль для специалиста.'},
		publishedAt: '2026-12-22',
		publishedLabel: '22 декабря 2026',
		title: 'Как выдать доступ к Яндекс Вебмастеру',
		description: 'Как владельцу сайта добавить пользователя в Яндекс Вебмастер, выбрать роль и проверить права. В конце можно собрать ссылку для клиента с сайтом, почтой и нужными разделами.',
	},
	{
		slug: 'ephemeral-github-actions-part-2',
		shareImage: {src: '/share/ephemeral-github-actions-part-2-2026-11-v2.jpg', alt: 'GitHub Actions. Настраиваем временные VPS. Практическая часть — от workflow до готовой сборки.'},
		publishedAt: '2026-11-13',
		publishedLabel: '13 ноября 2026',
		title: 'Настраиваем GitHub Actions на временных VPS — часть 2',
		description: 'Практика с исходниками Python и скачиваемым комплектом. Установка Control, GitHub App, workflow, первый демопроект, проверка S3 и удаление VPS в Timeweb Cloud.',
	},
	{
		slug: 'timeweb-developer-access',
		instruction: {service: 'Timeweb Cloud', task: 'Открыть разработчику доступ к проекту'},
		shareImage: {src: '/share/timeweb-developer-access-2026-11-v2.jpg', alt: 'Timeweb Cloud. Доступ разработчику. Настройка прав.'},
		publishedAt: '2026-11-04',
		publishedLabel: '4 ноября 2026',
		title: 'Как настроить доступ разработчика к проекту в Timeweb Cloud',
		description: 'Нужные права — управление проектом и поддержкой, финансы только для просмотра. Настройка пользователя со скриншотами и ограничение текущей панели Timeweb Cloud.',
	},
	{
		slug: 'tailscale-mac',
		instruction: {service: 'Mac через Tailscale', task: 'Настроить удалённый доступ к компьютеру'},
		shareImage: {src: '/share/tailscale-mac-2026-11-v1.jpg', alt: 'Tailscale. Ваш Mac — разработчик на связи. Удалённый доступ без передачи аккаунта.'},
		publishedAt: '2026-10-31',
		publishedLabel: '31 октября 2026',
		updatedAt: '2026-11-01',
		title: 'Как дать разработчику доступ к Mac через Tailscale',
		description: 'Пошаговая инструкция со скриншотами для владельца Mac. Установка Tailscale, доступ разработчику, удалённый вход, файлы, сон и проверка после перезагрузки. Без команд в терминале для владельца.',
	},
	{
		slug: 'yandex-metrika-handoff',
		instruction: {service: 'Яндекс Метрика', task: 'Создать счётчик и выдать доступ'},
		shareImage: {src: '/share/yandex-metrika-handoff-2026-11-v1.jpg', alt: 'Яндекс Метрика. Создать счётчик. Передать код. Не пароль.'},
		publishedAt: '2026-10-05',
		publishedLabel: '5 октября 2026',
		updatedAt: '2026-12-22',
		title: 'Как создать Яндекс Метрику и передать её разработчикам',
		description: 'Как создать счётчик Яндекс Метрики, передать код разработчику и выдать доступ к счётчику. В конце можно собрать ссылку для клиента с доменом, логинами и правами.',
	},
	{
		slug: 'ephemeral-github-actions',
		shareImage: {src: '/share/ephemeral-github-actions-2026-11-v1.jpg', alt: 'GitHub Actions. Платим за сборки, а не за простой. Временные серверы для CI.'},
		publishedAt: '2026-09-20',
		publishedLabel: '20 сентября 2026',
		updatedAt: '2026-11-13',
		title: 'GitHub Actions: платим за сборки, а не за простой',
		description: 'Временные серверы для GitHub Actions: оплата в рублях, понятный расчёт расходов и одна машина на сборку. Часть 1.',
	},
	{
		slug: 'mobile-app-testing',
		shareImage: {src: '/share/mobile-app-testing-2026-11-v1.jpg', alt: 'Google Play. От тестирования до публикации. 12 тестировщиков и 14 дней.'},
		publishedAt: '2026-09-08',
		publishedLabel: '8 сентября 2026',
		title: 'Как пройти обязательное тестирование в Google Play',
		description: '12 тестировщиков, 14 дней непрерывного участия, ежедневный план и заявка на публикацию.',
	},
];

export const publishedArticles = [...articles].sort((left, right) => right.publishedAt.localeCompare(left.publishedAt));
export const editorialArticles = publishedArticles.filter(article => !article.instruction);
export const instructions = publishedArticles
	.filter((article): article is ArticleSummary & {instruction: Instruction} => Boolean(article.instruction))
	.sort((left, right) => left.instruction.service.localeCompare(right.instruction.service, 'ru'));

function lastUpdated(items: ArticleSummary[]) {
	return items.reduce((latest, item) => {
		const date = item.updatedAt ?? item.publishedAt;
		return date > latest ? date : latest;
	}, '2026-12-28');
}

export const articlesUpdatedAt = lastUpdated(editorialArticles);
export const instructionsUpdatedAt = lastUpdated(instructions);
