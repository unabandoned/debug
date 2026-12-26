const {beforeEach, describe, it} = require('node:test');
const assert = require('assert');

// The browser build reads its storage when it loads, so the fake comes first
const items = new Map();
Object.defineProperty(globalThis, 'localStorage', {
	configurable: true,
	value: {
		getItem: key => items.has(key) ? items.get(key) : null,
		setItem: (key, value) => items.set(key, String(value)),
		removeItem: key => items.delete(key)
	}
});

const debug = require('../src/browser');

describe('debug browser', () => {
	beforeEach(() => {
		debug.disable();
		items.clear();
	});

	it('keeps the enabled namespaces in localStorage', () => {
		debug.enable('app:*');
		assert.strictEqual(items.get('debug'), 'app:*');
		assert.strictEqual(debug.load(), 'app:*');
		assert.strictEqual(debug('app:one').enabled, true);
		assert.strictEqual(debug('other').enabled, false);
		assert.strictEqual(debug.disable(), 'app:*');
		assert.strictEqual(items.has('debug'), false);
	});

	it('colors the namespace with CSS', () => {
		const log = debug('app');
		log.enabled = true;
		log.useColors = true;
		let given;
		log.log = (...args) => {
			given = args;
		};

		log('hello %s', 'world');
		assert.match(given[0], /^%capp %chello %s%c \+\d+ms$/);
		assert.deepStrictEqual(given.slice(1), ['color: ' + log.color, 'color: inherit', 'world', 'color: ' + log.color]);
	});

	it('logs plain text without colors', () => {
		const log = debug('app');
		log.enabled = true;
		log.useColors = false;
		let given;
		log.log = (...args) => {
			given = args;
		};

		log('value %j', {a: 1});
		assert.match(given[0], /^app value {"a":1} \+\d+ms$/);
	});
});
