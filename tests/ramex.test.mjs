import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCrmForms} from '../src/lib/crm-handoff.ts';

const parse = query => parseCrmForms(new URLSearchParams(query));

test('Ramex ignores unrelated settings and credentials', () => {
	const guide = parse('api_key=test&token=test&method=token&integration=other&email=test');
	assert.equal(guide.errors.size, 0);
	assert.equal(guide.params.size, 0);
	assert.deepEqual(guide.forms, []);
});

test('old Ramex links reopen and reshare only the site and selected forms', () => {
	const guide = parse('domain=https://Тест.рф/catalog&form=callback&form=product&form=cart&form=callback&also=amocrm' +
		'&api_key=secret&method=token&integration=other&redirect_uri=https://example.com');
	assert.equal(guide.errors.size, 0);
	assert.deepEqual([...guide.params], [
		['domain', 'тест.рф'], ['form', 'callback'], ['form', 'product'], ['form', 'cart'],
	]);
	assert.equal(guide.domain, 'тест.рф');
	assert.deepEqual(guide.forms, ['Обратный звонок', 'Запрос из карточки товара', 'Расчёт корзины']);
	assert.deepEqual(parseCrmForms(guide.params), guide);
	assert.deepEqual(parse('also=amocrm'), parse(''));
});

test('an invalid site or unknown form still rejects the link', () => {
	for (const query of ['domain=<script>', 'domain=a.ru&domain=b.ru', 'form=__proto__', 'form=cart&form=unknown', 'domain=user:pass@example.org']) {
		assert.ok(parse(query).errors.size, query);
	}
});
