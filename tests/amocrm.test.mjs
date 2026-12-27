import test from 'node:test';
import assert from 'node:assert/strict';
import {amoAccount, parseAmo} from '../src/lib/amocrm.ts';

const parse = query => parseAmo(new URLSearchParams(query));

test('the default flow requests approval, never token exchange or a personal login', () => {
	const guide = parse('');
	assert.equal(guide.method, 'oauth');
	assert.equal(guide.params.size, 0);
	assert.equal(guide.errors.size, 0);
	assert.equal(guide.integration, 'Заявки с сайта');
});

test('share links retain the domain and selected forms without copying credentials or the reply', () => {
	const guide = parse('domain=https://Тест.рф/catalog&form=callback&form=product&form=cart&form=callback' +
		'&access_token=secret&token=secret&code=secret&client_secret=secret&account=example&manager=test&pipeline=sales&redirect_uri=https://example.com');
	assert.equal(guide.errors.size, 0);
	assert.equal(guide.integration, 'Заявки с тест.рф');
	assert.deepEqual(guide.forms, ['Обратный звонок', 'Запрос из карточки товара', 'Расчёт корзины']);
	assert.deepEqual([...guide.params.keys()], ['domain', 'form', 'form', 'form']);
	assert.deepEqual(parseAmo(guide.params).forms, guide.forms);
});

test('token instructions require an explicitly named existing integration', () => {
	const guide = parse('domain=example.org&method=token&integration=Основной+сайт');
	assert.equal(guide.errors.size, 0);
	assert.equal(parseAmo(guide.params).method, 'token');
	assert.equal(parseAmo(guide.params).integration, 'Основной сайт');
	for (const query of ['method=token', 'method=secret', 'method=oauth&method=token', 'form=__proto__', 'form=cart&form=other',
		'domain=bad', 'domain=a.ru&domain=b.ru', 'integration=a&integration=b', 'integration=<b>', 'integration=https://example.org']) {
		assert.ok(parse(query).errors.size, query);
	}
});

test('only the amoCRM account origin is copied from a browser URL', () => {
	for (const address of ['company.amocrm.ru', ' HTTPS://Company.amocrm.ru/leads/detail/123/?code=secret#note ', 'company.amocrm.ru?token=secret']) {
		assert.equal(amoAccount(address), 'https://company.amocrm.ru');
	}
	for (const invalid of ['www.amocrm.ru', 'https://amocrm.ru', 'crm.amocrm.ru.evil.org', 'crm.amocrm.ru@example.net',
		'https://user@company.amocrm.ru', 'test.xyz', 'example.com/firm.amocrm.ru', 'company.amocrm.ru:8080', '']) {
		assert.equal(amoAccount(invalid), '', invalid);
	}
});
