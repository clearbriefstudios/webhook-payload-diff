'use strict';

var assert = require('assert');
var Logic = require('../assets/logic.js');

var checks = 0;
function ok(name, fn) {
  fn();
  checks++;
  console.log('ok - ' + name);
}

ok('typeOf distinguishes null, array, object, primitives', function () {
  assert.strictEqual(Logic.typeOf(null), 'null');
  assert.strictEqual(Logic.typeOf([]), 'array');
  assert.strictEqual(Logic.typeOf({}), 'object');
  assert.strictEqual(Logic.typeOf('x'), 'string');
  assert.strictEqual(Logic.typeOf(1), 'number');
  assert.strictEqual(Logic.typeOf(true), 'boolean');
  assert.strictEqual(Logic.typeOf(undefined), 'undefined');
});

ok('diff detects added and removed keys', function () {
  var a = { keep: 1, gone: 2 };
  var b = { keep: 1, fresh: 3 };
  var r = Logic.diff(a, b);
  assert.deepStrictEqual(r.added, ['fresh']);
  assert.deepStrictEqual(r.removed, ['gone']);
  assert.deepStrictEqual(r.changed, []);
});

ok('diff detects type changes with from/to', function () {
  var a = { amount: 1000 };
  var b = { amount: '1000' };
  var r = Logic.diff(a, b);
  assert.deepStrictEqual(r.changed, [{ path: 'amount', from: 'number', to: 'string' }]);
});

ok('diff reports nested paths in sorted order', function () {
  var a = { user: { email: 'a@x' }, items: [{ qty: 1 }] };
  var b = { user: {}, items: [{ qty: '1' }] };
  var r = Logic.diff(a, b);
  assert.deepStrictEqual(r.removed, ['user.email']);
  assert.deepStrictEqual(r.changed, [{ path: 'items[0].qty', from: 'number', to: 'string' }]);
});

ok('diff ignores volatile keys at any depth', function () {
  var a = { id: 1, data: { timestamp: 'a', value: 1 } };
  var b = { id: 2, data: { timestamp: 'b', value: 1 } };
  var r = Logic.diff(a, b, { ignoreKeys: ['id', 'timestamp'] });
  assert.deepStrictEqual(r.added, []);
  assert.deepStrictEqual(r.removed, []);
  assert.deepStrictEqual(r.changed, []);
});

ok('diff supports case-insensitive key matching', function () {
  var a = { User: { Email: 'a@x' } };
  var b = { user: { email: 'a@x' } };
  var r = Logic.diff(a, b, { caseInsensitive: true });
  assert.deepStrictEqual(r.added, []);
  assert.deepStrictEqual(r.removed, []);
  assert.deepStrictEqual(r.changed, []);
});

ok('diff reports array length differences as added/removed indices', function () {
  var a = { items: [1, 2] };
  var b = { items: [1, 2, 3] };
  var r = Logic.diff(a, b);
  assert.deepStrictEqual(r.added, ['items[2]']);
  assert.deepStrictEqual(r.removed, []);
});

ok('parseJson rejects empty and invalid input', function () {
  assert.throws(function () { Logic.parseJson(''); }, /Empty input/);
  assert.throws(function () { Logic.parseJson('{bad'); }, /JSON/);
  assert.deepStrictEqual(Logic.parseJson('{"a":1}'), { a: 1 });
});

ok('encode/decode ignore list round-trips', function () {
  var encoded = Logic.encodeIgnoreList(['id', ' timestamp ', 'request_id']);
  assert.strictEqual(encoded, 'id,timestamp,request_id');
  assert.deepStrictEqual(Logic.decodeIgnoreList(encoded), ['id', 'timestamp', 'request_id']);
  assert.deepStrictEqual(Logic.decodeIgnoreList(''), []);
});

console.log('ok - ' + checks + ' checks passed');
