import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTimeweb} from '../src/lib/timeweb-access.ts';

const read = query => parseTimeweb(new URLSearchParams(query));

test('the 1Сайт guide defaults to the six developer permissions', () => {
	const {params, errors, permissions} = read('');
	assert.equal(errors.size, 0);
	assert.equal(params.get('suffix'), 'dev');
	assert.deepEqual(permissions, ['ftp', 'sites', 'support', 'db', 'cron', 'logs']);
	assert.deepEqual(params.getAll('permission'), permissions);
});

test('shared links retain only the domain, login suffix and chosen rights', () => {
	const {params, errors} = read('domain=https://EXAMPLE.ru/path&suffix=Web2&permission=logs&permission=sites&permission=sites&password=secret&email=owner');
	assert.equal(errors.size, 0);
	assert.equal(params.toString(), 'domain=example.ru&suffix=web2&permission=sites&permission=logs');
	assert.deepEqual(parseTimeweb(params).permissions, ['sites', 'logs']);
});

test('invalid selections never produce a link with broader rights', () => {
	for (const query of ['permission=', 'permission=logs', 'permission=domains', 'permission=ftp&permission=finance']) {
		const {errors, params} = read(query);
		assert.ok(errors.has('permission'), query);
		assert.equal(params.has('permission'), false);
	}
});

test('a login ending is separate from the owner login and must be unambiguous', () => {
	for (const suffix of ['', 'site_dev', '12dev', 'developer', 'dev&suffix=web', 'a<script>']) {
		assert.ok(read('suffix=' + suffix).errors.has('suffix'), suffix);
	}
	for (const domain of ['bad', 'user@example.ru', 'example.ru&domain=example.org']) {
		assert.ok(read('domain=' + domain).errors.has('domain'), domain);
	}
});
