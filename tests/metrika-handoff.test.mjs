import test from 'node:test';
import assert from 'node:assert/strict';
import {handoffKeys, parseHandoff, yandexLogin} from '../src/lib/metrika-handoff.ts';

test('a generic guide stays generic and re-sharing drops unrelated query data', () => {
	for (const query of ['', 'utm_source=chat&token=private&redirect=https://example.org']) {
		const {params, errors} = parseHandoff(new URLSearchParams(query));
		assert.equal(params.size, 0);
		assert.equal(errors.size, 0);
	}
});

test('the client gets the normalized domain, every recipient and the exact requested settings', () => {
	const source = new URLSearchParams({
		domain: ' https://Пример.РФ/catalog/?token=private#section ',
		email: 'Test.One@yandex.ru, test.two@ya.ru\ntest.one',
		access: 'analytics', webmaster: 'view',
		name: 'Интернет-магазин «А & Б»', timezone: 'Москва (UTC+3)', currency: 'rub',
		webvisor: '0', subdomains: '1',
	});
	const {params, errors} = parseHandoff(source);
	assert.equal(errors.size, 0);
	assert.equal(params.get('domain'), 'пример.рф');
	assert.deepEqual(params.getAll('email'), ['test.one@yandex.ru', 'test.two@ya.ru']);
	assert.equal(params.get('currency'), 'RUB');
	for (const key of ['name', 'timezone', 'access', 'webmaster', 'webvisor', 'subdomains']) {
		assert.equal(params.get(key), source.get(key));
	}
	assert.deepEqual(new Set(params.keys()), new Set(handoffKeys));
	assert.deepEqual([...parseHandoff(new URLSearchParams(params.toString())).params], [...params]);
});

test('email can be repeated or supplied alone without requesting broad permissions', () => {
	const {params} = parseHandoff(new URLSearchParams('email=dev.demo%40yandex.ru&email=seo-demo&email=team%40company.example'));
	assert.deepEqual(params.getAll('email').map(yandexLogin), ['dev.demo', 'seo-demo', 'team@company.example']);
	assert.equal(params.has('access'), false);
	assert.equal(params.has('webmaster'), false);
});

test('a bad address does not silently produce a partial list or an access request', () => {
	for (const email of ['', 'test@yandex.ru, invalid@', 'user@@example.org', '<b>test</b>', 'abc '.repeat(400)]) {
		const {params, errors} = parseHandoff(new URLSearchParams({email, access: 'edit', webmaster: 'edit', domain: 'example.ru'}));
		assert.ok(errors.has('email'));
		assert.deepEqual([...params], [['domain', 'example.ru']]);
	}
});

test('rejects malformed or unsafe settings and accepts only known rights for each service', () => {
	for (const domain of ['javascript:alert(1)', 'https://owner:pwd@example.ru', 'bad..ru', 'no spaces.ru', 'example.ru:80']) {
		const {params, errors} = parseHandoff(new URLSearchParams({
			domain, email: 'demo', name: '<img src=x>', currency: '123', timezone: 'X'.repeat(81),
			access: '__proto__', webmaster: 'analytics', webvisor: 'on', subdomains: 'constructor',
		}));
		assert.deepEqual([...params], [['email', 'demo']]);
		assert.deepEqual([...errors.keys()], ['domain', 'name', 'timezone', 'currency']);
	}
});
