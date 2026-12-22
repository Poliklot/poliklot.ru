import test from 'node:test';
import assert from 'node:assert/strict';
import {parseWebmaster, siteAddress, webmasterSections} from '../src/lib/webmaster-access.ts';

const sample = {domain: 'example.org', email: 'demo@yandex.ru', access: 'view'};

test('a Webmaster link preserves the exact site variant without URL secrets or counter fields', () => {
	for (const url of ['https://пример.рф', 'http://www.example.org', 'https://www.example.org']) {
		const input = new URLSearchParams({...sample, domain: url + '/path?token=secret#extra', currency: 'RUB', name: 'Site'});
		const {params, errors} = parseWebmaster(input);
		assert.equal(errors.size, 0);
		assert.equal(siteAddress(params.get('domain')), url);
		assert.deepEqual([...params.keys()], ['domain', 'email', 'access']);
		assert.equal(parseWebmaster(params).params.toString(), params.toString());
	}
	for (const domain of ['bad', 'https://user:pass@example.org', 'broken..org', 'javascript:alert(1)', '//example.org']) {
		assert.ok(parseWebmaster(new URLSearchParams({...sample, domain})).errors.has('domain'));
	}
});

test('Webmaster keeps full addresses for input, deduplicating Yandex logins', () => {
	const input = new URLSearchParams({...sample, email: 'Demo@Ya.Ru\nDEMO@yandex.ru, seo@yandex.ru'});
	input.append('email', 'team@company.example');
	const {params, errors} = parseWebmaster(input);
	assert.equal(errors.size, 0);
	assert.deepEqual(params.getAll('email'), ['demo@ya.ru', 'seo@yandex.ru', 'team@company.example']);
	assert.deepEqual([...parseWebmaster(params).params], [...params]);
	for (const email of ['', 'barelogin', 'test@', 'demo@ya.ru, invalid', 'a@ya.ru\n'.repeat(160)]) {
		const invalid = parseWebmaster(new URLSearchParams({...sample, email, access: 'edit'}));
		assert.ok(invalid.errors.has('email'));
		assert.deepEqual([...invalid.params], [['domain', 'example.org']]);
	}
});

test('only explicit Webmaster roles can be shared, with valid sections for partial access', () => {
	for (const access of ['', 'analytics', 'owner', 'constructor', '__proto__']) {
		const {params, errors} = parseWebmaster(new URLSearchParams({...sample, access}));
		assert.ok(errors.has('access'));
		assert.equal(params.has('access'), false);
	}
	for (const access of ['view', 'edit']) {
		const {params, errors} = parseWebmaster(new URLSearchParams({...sample, access, section: 'feeds'}));
		assert.equal(errors.size, 0);
		assert.equal(params.has('section'), false);
	}
	const form = new URLSearchParams({...sample, access: 'partial'});
	assert.ok(parseWebmaster(form).errors.has('section'));
	for (const key of ['reviews', 'indexing', 'reviews']) form.append('section', key);
	const {params, errors} = parseWebmaster(form);
	assert.equal(errors.size, 0);
	assert.deepEqual(params.getAll('section'), ['indexing', 'reviews']);
	assert.equal(parseWebmaster(params).params.toString(), params.toString());
	for (const key of Object.keys(webmasterSections)) {
		form.set('section', key);
		assert.equal(parseWebmaster(form).params.get('section'), key);
	}
	form.append('section', 'unknown');
	assert.ok(parseWebmaster(form).errors.has('section'));
});
