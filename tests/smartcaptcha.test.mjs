import test from 'node:test';
import assert from 'node:assert/strict';
import {captchaKeys, parseCaptcha} from '../src/lib/smartcaptcha.ts';

const read = input => parseCaptcha(new URLSearchParams(input));

test('the public guide uses an example, a shared guide requires a valid host', () => {
	assert.equal(read('').errors.size, 0);
	assert.equal(read('').host, '');
	assert.equal(read('domain=example.org').captcha, 'site-captcha');
	for (const domain of ['', 'example', '127.0.0.1', 'user@example.org', '*.example.org', 'example.org:8080', 'xn--a.ru']) {
		assert.ok(read({domain}).errors.has('domain'), domain);
	}
	assert.ok(read('domain=a.ru&domain=b.ru').errors.has('domain'));
});

test('Unicode domains display in the guide, ASCII hostnames go in the Cloud console', () => {
	const {params, host, errors} = read({domain: 'https://ПРИМЕР.РФ/page', captcha: 'Site-2'});
	assert.equal(errors.size, 0);
	assert.equal(params.get('domain'), 'пример.рф');
	assert.equal(params.get('captcha'), 'site-2');
	assert.equal(host, 'xn--e1afmkfd.xn--p1ai');
	assert.equal(read(params).host, host);
	assert.equal(read({domain: 'shop.example.org'}).host, 'shop.example.org');
});

test('captcha names follow the Cloud limits and reject ambiguous input', () => {
	for (const captcha of ['', 'a', '5site', 'site-', 'мой-сайт', 'a_b', 'x'.repeat(64), '<svg>']) {
		assert.ok(read({captcha}).errors.has('captcha'), captcha);
	}
	for (const captcha of ['a1', 'a'.repeat(63), 'site-2']) assert.equal(read({captcha}).errors.size, 0);
	assert.ok(read('captcha=first&captcha=second').errors.has('captcha'));
});

test('a generated instruction never forwards credentials or unrelated URL parameters', () => {
	const {params} = read('domain=EXAMPLE.ru&captcha=test&serverKey=secret&clientKey=secret&email=owner');
	assert.equal(params.toString(), 'domain=example.ru&captcha=test');
	assert.deepEqual([...params.keys()], captchaKeys);
});
