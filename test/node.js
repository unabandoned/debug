const {afterEach, describe, it, mock} = require('node:test');
const assert = require('assert');
const {spawnSync} = require('child_process');
const path = require('path');
const util = require('util');
const debug = require('../src');

const root = path.join(__dirname, '..');

function run(code, env) {
	const result = spawnSync(process.execPath, ['-e', code], {cwd: root, encoding: 'utf8', env: {PATH: process.env.PATH, ...env}});
	assert.strictEqual(result.status, 0, result.stderr);
	return result;
}

describe('debug node', () => {
	afterEach(() => mock.restoreAll());

	it('is what the main entry loads', () => {
		assert.strictEqual(debug, require('../src/node'));
	});

	it('calls util.formatWithOptions', () => {
		debug.enable('*');
		const write = mock.method(process.stderr, 'write', () => true);
		const format = mock.method(util, 'formatWithOptions');
		debug('formatting options')('hello world');
		write.mock.restore();
		assert.strictEqual(format.mock.callCount(), 1);
	});

	it('calls util.formatWithOptions with inspectOpts', () => {
		debug.enable('*');
		const options = {hideDate: true, colors: true, depth: 10, showHidden: true};
		Object.assign(debug.inspectOpts, options);
		const write = mock.method(process.stderr, 'write', () => true);
		const format = mock.method(util, 'formatWithOptions');
		debug('format with inspectOpts')('hello world2');
		write.mock.restore();
		assert.deepStrictEqual(format.mock.calls[0].arguments[0], options);
	});

	it('writes to stderr only the namespaces in DEBUG', () => {
		const {stdout, stderr} = run('const d = require(\'./\'); d(\'a\')(\'one %o\', {n: 1}); d(\'b\')(\'two\')', {DEBUG: 'a', DEBUG_COLORS: 'no', DEBUG_HIDE_DATE: 'yes'});
		assert.strictEqual(stdout, '');
		assert.strictEqual(stderr, 'a one { n: 1 }\n');
	});

	it('uses the wide palette when supports-color reports 256 colors', () => {
		const count = env => Number(run('process.stdout.write(String(require(\'./\').colors.length))', env).stdout);
		assert.strictEqual(count({FORCE_COLOR: '0'}), 6);
		assert.strictEqual(count({FORCE_COLOR: '2'}), 76);
	});
});
