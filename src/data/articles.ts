export interface ArticleSummary {
	slug: string;
	accessService?: string;
	publishedAt: string;
	publishedLabel: string;
	updatedAt?: string;
	title: string;
	description: string;
	shareImage: {src: string; alt: string};
}

const articles: readonly ArticleSummary[] = [
	{
		slug: 'timeweb-hosting-access',
		accessService: 'Timeweb Хостинг · 1Сайт',
		shareImage: {src: '/share/timeweb-hosting-access-2026-12-v1.jpg', alt: 'Timeweb. Доступ разработчику к хостингу на тарифе «1Сайт».'},
		publishedAt: '2026-12-25',
		publishedLabel: '25 декабря 2026',
		title: 'Как выдать разработчику доступ к хостингу Timeweb на тарифе «1Сайт»',
		description: 'Как подключить тариф «1Сайт» на timeweb.ru, создать отдельного пользователя ПУ/FTP и открыть доступ к файлам, сайту, базе данных, логам, Crontab и поддержке.',
	},
	{
		slug: 'mytracker-access',
		accessService: 'MyTracker',
		shareImage: {src: '/share/mytracker-access-2026-12-v2.jpg', alt: 'MyTracker. Как пригласить специалиста, выбрать роль и настроить разрешения.'},
		publishedAt: '2026-12-23',
		publishedLabel: '23 декабря 2026',
		title: 'Как выдать доступ к MyTracker',
		description: 'Как пригласить специалиста в MyTracker, выбрать роль, настроить разрешения и изменить доступ существующего пользователя.',
	},
	{
		slug: 'yandex-webmaster-access',
		accessService: 'Яндекс Вебмастер',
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
		accessService: 'Timeweb Cloud',
		shareImage: {src: '/share/timeweb-developer-access-2026-11-v2.jpg', alt: 'Timeweb Cloud. Доступ разработчику. Настройка прав.'},
		publishedAt: '2026-11-04',
		publishedLabel: '4 ноября 2026',
		title: 'Как настроить доступ разработчика к проекту в Timeweb Cloud',
		description: 'Нужные права — управление проектом и поддержкой, финансы только для просмотра. Настройка пользователя со скриншотами и ограничение текущей панели Timeweb Cloud.',
	},
	{
		slug: 'tailscale-mac',
		accessService: 'Mac через Tailscale',
		shareImage: {src: '/share/tailscale-mac-2026-11-v1.jpg', alt: 'Tailscale. Ваш Mac — разработчик на связи. Удалённый доступ без передачи аккаунта.'},
		publishedAt: '2026-10-31',
		publishedLabel: '31 октября 2026',
		updatedAt: '2026-11-01',
		title: 'Как дать разработчику доступ к Mac через Tailscale',
		description: 'Пошаговая инструкция со скриншотами для владельца Mac. Установка Tailscale, доступ разработчику, удалённый вход, файлы, сон и проверка после перезагрузки. Без команд в терминале для владельца.',
	},
	{
		slug: 'yandex-metrika-handoff',
		accessService: 'Яндекс Метрика',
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
export const editorialArticles = publishedArticles.filter(article => !article.accessService);
export const accessGuides = publishedArticles
	.filter((article): article is ArticleSummary & {accessService: string} => Boolean(article.accessService))
	.sort((left, right) => left.accessService.localeCompare(right.accessService, 'ru'));

export const articlesUpdatedAt = publishedArticles.reduce((latest, article) => {
	const modifiedAt = article.updatedAt ?? article.publishedAt;
	return modifiedAt > latest ? modifiedAt : latest;
}, '2026-09-09');
