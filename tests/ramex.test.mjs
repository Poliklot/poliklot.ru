import test from 'node:test';
import assert from 'node:assert/strict';
import {parseAmo} from '../src/lib/amocrm.ts';
import {parseRamex, ramexKeys} from '../src/lib/ramex.ts';

const parse = query => parseRamex(new URLSearchParams(query));

test('Ramex alone is the default even when given unrelated CRM or credential parameters', () => {
	const guide = parse('api_key=test&token=test&method=token&integration=other&email=test');
	assert.equal(guide.errors.size, 0);
	assert.equal(guide.amoLink, '');
	assert.equal(guide.params.size, 0);
	assert.deepEqual(guide.forms, []);
});

test('the optional amoCRM link carries over only the site and selected forms', () => {
	const guide = parse('domain=https://Тест.рф/catalog&form=callback&form=product&form=cart&form=callback&also=amocrm' +
		'&api_key=secret&method=token&integration=other&redirect_uri=https://example.com');
	assert.equal(guide.errors.size, 0);
	assert.deepEqual([...new Set(guide.params.keys())], ramexKeys);
	assert.equal(guide.domain, 'тест.рф');
	assert.deepEqual(guide.forms, ['Обратный звонок', 'Запрос из карточки товара', 'Расчёт корзины']);
	assert.deepEqual(parseRamex(guide.params), guide);
	const url = new URL(guide.amoLink, 'https://poliklot.ru');
	assert.equal(url.origin + url.pathname, 'https://poliklot.ru/articles/amocrm-access/');
	assert.deepEqual([...url.searchParams.keys()], ['domain', 'form', 'form', 'form']);
	const amo = parseAmo(url.searchParams);
	assert.equal(amo.domain, guide.domain);
	assert.deepEqual(amo.forms, guide.forms);
	assert.equal(amo.method, 'oauth');
	assert.equal(parse('also=amocrm').amoLink, '/articles/amocrm-access/');
});

test('an invalid share link cannot redirect or silently change the requested forms', () => {
	for (const query of ['domain=<script>&also=amocrm', 'domain=a.ru&domain=b.ru', 'form=__proto__', 'form=cart&form=unknown&also=amocrm',
		'also=https://example.com', 'also=amocrm&also=amocrm', 'domain=user:pass@example.org']) {
		const guide = parse(query);
		assert.ok(guide.errors.size, query);
		assert.equal(guide.amoLink, '', query);
	}
});
