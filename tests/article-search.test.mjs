import test from 'node:test';
import assert from 'node:assert/strict';
import { searchArticles } from '../src/lib/article-search.ts';
import { instructions, editorialArticles, publishedArticles } from '../src/data/articles.ts';

const articles = publishedArticles.map((article) => ({
	url: `/articles/${article.slug}/`, title: article.title, description: [article.description, article.instruction?.task].join(' '),
	service: article.instruction?.service,
	body: article.slug === 'ephemeral-github-actions' ? 'Одноразовый runner. Kubernetes и Flutter.' : '',
}));

test('empty queries restore all articles', () => {
	assert.deepEqual(searchArticles(articles, '   '), articles.map((article) => article.url));
});

test('Russian names, spelling variations and е/ё work', () => {
	for (const query of ['МЕТРИКА', '  яндекс   счетчик ', 'счетик']) {
		assert.deepEqual(searchArticles(articles, query), ['/articles/yandex-metrika-handoff/'], query);
	}
});

test('full text is searchable, with all words required across fields', () => {
	assert.deepEqual(searchArticles(articles, 'Kubernetes'), ['/articles/ephemeral-github-actions/']);
	assert.deepEqual(searchArticles(articles, 'github flutter'), ['/articles/ephemeral-github-actions/']);
	assert.deepEqual(searchArticles(articles, 'Kubernetes Яндекс'), []);
	assert.deepEqual(searchArticles(articles, 'zzzznonexistentzzzz'), []);
});

test('Tailscale Mac guide is discoverable by product and task', () => {
	for (const query of ['tailscale mac', 'удаленный доступ mac', 'перезагрузки tailscale']) {
		assert.deepEqual(searchArticles(articles, query), ['/articles/tailscale-mac/'], query);
	}
});

test('Timeweb search distinguishes the hosting plan from Cloud access', () => {
	const hosting = '/articles/timeweb-hosting-access/';
	const cloud = '/articles/timeweb-developer-access/';
	assert.deepEqual(searchArticles(articles, 'timeweb доступ').sort(), [cloud, hosting]);
	assert.deepEqual(searchArticles(articles, 'разработчику финансы'), [cloud]);
	assert.deepEqual(searchArticles(articles, 'timeweb хостинг'), [hosting]);
	assert.equal(searchArticles(articles, '1Сайт')[0], hosting);
});

test('amoCRM handoff is discoverable by service and lead routing', () => {
	for (const query of ['amoCRM', 'amo crm', 'заявки воронку']) {
		assert.equal(searchArticles(articles, query)[0], '/articles/amocrm-access/', query);
	}
});

test('Ramex handoff is searchable by name and site integration', () => {
	for (const query of ['Ramex', 'Ramix', 'Рамекс', 'Рамикс', 'ключ API для форм']) {
		assert.equal(searchArticles(articles, query)[0], '/articles/ramex-access/', query);
	}
});

test('the practical CI sequel is discoverable without replacing the first part', () => {
	assert.deepEqual(searchArticles(articles, 'Python S3'), ['/articles/ephemeral-github-actions-part-2/']);
	assert.deepEqual(searchArticles(articles, 'удаление VPS'), ['/articles/ephemeral-github-actions-part-2/']);
	const matches = searchArticles(articles, 'github');
	assert.ok(matches.includes('/articles/ephemeral-github-actions/'));
	assert.ok(matches.includes('/articles/ephemeral-github-actions-part-2/'));
});

test('the reading list and the service directory cover every publication once', () => {
	for (const slug of ['amocrm-access', 'ramex-access', 'mytracker-access', 'tailscale-mac', 'timeweb-developer-access', 'timeweb-hosting-access', 'yandex-metrika-handoff', 'yandex-webmaster-access', 'yandex-smartcaptcha']) {
		assert.ok(instructions.some(guide => guide.slug === slug), slug);
	}
	for (const slug of ['ephemeral-github-actions-part-2', 'ephemeral-github-actions', 'mobile-app-testing']) {
		assert.ok(editorialArticles.some(article => article.slug === slug), slug);
	}
	assert.deepEqual([...instructions, ...editorialArticles].map(item => item.slug).sort(), publishedArticles.map(item => item.slug).sort());
});

test('section queries ignore incidental mentions in full text, while service searches retain the full title', () => {
	const catalog = articles.map(article => ({...article, body: 'Статьи, инструкции и доступы'}));
	const urls = items => items.map(item => `/articles/${item.slug}/`);
	for (const query of ['доступ', 'Доступы', 'как выдать доступ?', 'Инструкции', 'Гайды']) {
		assert.deepEqual(searchArticles(catalog, query).sort(), urls(instructions).sort());
	}
	assert.deepEqual(searchArticles(catalog, 'Статьи'), urls(editorialArticles));
	for (const guide of instructions) {
		assert.ok(searchArticles(catalog, guide.instruction.service).includes(`/articles/${guide.slug}/`));
	}
	assert.deepEqual(searchArticles(catalog, 'выдать доступ Mac'), ['/articles/tailscale-mac/']);
});

test('each catalog searches only its own publications and supports action names', () => {
	const materials = articles.filter(article => !article.service);
	const guides = articles.filter(article => article.service);
	assert.deepEqual(searchArticles(materials, 'Ramex'), []);
	assert.deepEqual(searchArticles(guides, 'GitHub'), []);
	assert.deepEqual(searchArticles(materials, 'Материалы'), materials.map(article => article.url));
	assert.equal(searchArticles(guides, 'защитить формы')[0], '/articles/yandex-smartcaptcha/');
	assert.equal(searchArticles(guides, 'выбрать тариф')[0], '/articles/timeweb-hosting-access/');
});
