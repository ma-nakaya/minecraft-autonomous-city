const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('保管箱への操作と破壊を防ぎ、別の場所は妨げない', () => {
  const handlers = {};
  const signal = { subscribe() {} };
  // 実 API では同一イベントへ複数の購読が共存するため、全購読を集めて順に呼ぶ
  const beforeEvents = Object.fromEntries(['playerBreakBlock', 'playerInteractWithBlock'].map((name) => [name, { subscribe(fn) { (handlers[name] ||= []).push(fn); } }]));
  const world = { beforeEvents, afterEvents: new Proxy({}, { get: () => signal }) };
  const system = { afterEvents: { scriptEventReceive: signal }, runInterval() {}, runTimeout() {} };
  const source = fs.readFileSync(path.join(__dirname, '../behavior_pack/scripts/main.js'), 'utf8').replace(/^import .*;\s*$/gm, '');
  vm.runInNewContext(source, { world, system, ItemStack: class {}, ActionFormData: class {}, console: { log() {} } });
  for (const name of ['playerBreakBlock', 'playerInteractWithBlock']) {
    assert.ok(Array.isArray(handlers[name]) && handlers[name].length > 0, `${name} の購読があること`);
    for (const [dimension, z, expected] of [['minecraft:overworld', 16, true], ['minecraft:overworld', 15, false], ['minecraft:nether', 16, false]]) {
      const event = { block: { dimension: { id: dimension }, location: { x: 3, y: 64, z } }, cancel: false };
      for (const handler of handlers[name]) handler(event);
      assert.equal(event.cancel, expected, `${name}: ${dimension}, z=${z}`);
    }
  }
});
