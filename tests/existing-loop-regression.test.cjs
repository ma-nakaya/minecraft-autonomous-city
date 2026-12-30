const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createGame({ awake = false } = {}) {
  const properties = new Map([['autocity:city_built', true]]);
  const intervals = new Map();
  const messages = [];
  let health = 20;
  const player = { name: '旅人', location: { x: 75, y: 43, z: 8 }, sendMessage: (message) => messages.push(message), getComponent: () => undefined };
  const boss = { nameTag: '水を抱える主', location: { x: 75, y: 43, z: 8 }, getDynamicProperty: () => undefined, getComponent: () => ({ currentValue: health, effectiveMax: 100, setCurrentValue: (value) => { health = value; } }) };
  if (awake) properties.set('autocity:scenario', JSON.stringify({ phase: 'unsealed', bossState: 'awake' }));
  const signal = { subscribe() {} };
  const world = {
    afterEvents: new Proxy({}, { get: () => signal }),
    getDynamicProperty: (key) => properties.get(key),
    setDynamicProperty: (key, value) => properties.set(key, value),
    getAbsoluteTime: () => 0,
    getTimeOfDay: () => 0,
    getAllPlayers: () => awake ? [player] : [],
    getDimension: () => ({ getEntities: ({ type }) => type === 'minecraft:wither_skeleton' && awake ? [boss] : [] }),
  };
  // 同じ周期のインターバルが複数登録されるようになったため、対象は最初に登録されたものに固定する
  const system = { currentTick: 42, afterEvents: { scriptEventReceive: signal }, runInterval: (fn, ticks) => { if (!intervals.has(ticks)) intervals.set(ticks, fn); }, runTimeout() {} };
  const source = fs.readFileSync(path.join(__dirname, '../behavior_pack/scripts/main.js'), 'utf8').replace(/^import .*;\s*$/gm, '');
  vm.runInNewContext(source, { world, system, ItemStack: class {}, ActionFormData: class {}, console: { log() {} } });
  return { intervals, properties, messages, getHealth: () => health };
}

test('主ループは初回に既存の Claim とシナリオを初期化する', () => {
  const game = createGame();
  game.intervals.get(200)();
  assert.ok(JSON.parse(game.properties.get('autocity:claims')).well_water_low);
  assert.equal(JSON.parse(game.properties.get('autocity:scenario')).phase, 'rumor');
});

test('試練の定期判定は遭遇を開始し番人の体力下限を保つ', () => {
  const game = createGame({ awake: true });
  game.intervals.get(20)();
  assert.equal(JSON.parse(game.properties.get('autocity:scenario')).phase, 'confrontation');
  assert.equal(game.getHealth(), 30);
  assert.ok(game.messages.some((message) => message.includes('認可試練')));
});

test('近接チャットと会話メニューは従来の話題を住民に伝える', async () => {
  const properties = new Map();
  const handlers = {};
  const choices = [3, 0]; // 会話メニュー刷新後: 本体で「噂を伝える」(3) → 話題一覧の先頭 (0)
  let brain = JSON.stringify({ name: 'カイト', job: '漁師', beliefs: {} });
  const resident = { typeId: 'autocity:resident', location: { x: 0, y: 0, z: 0 }, getDynamicProperty: () => brain, setDynamicProperty: (_key, value) => { brain = value; } };
  const player = { id: 'player', name: '旅人', location: { x: 1, y: 0, z: 0 }, sendMessage() {} };
  const world = {
    afterEvents: new Proxy({}, { get: (_target, name) => ({ subscribe: (fn) => { handlers[name] = fn; } }) }),
    getDynamicProperty: (key) => properties.get(key),
    setDynamicProperty: (key, value) => properties.set(key, value),
    getAbsoluteTime: () => 0,
    getTimeOfDay: () => 6000,
    getDimension: () => ({ getEntities: () => [resident] }),
  };
  const system = { currentTick: 42, afterEvents: { scriptEventReceive: { subscribe() {} } }, runInterval() {}, runTimeout() {}, run: (fn) => fn() };
  class Form {
    title() { return this; }
    body() { return this; }
    button() { return this; }
    async show() { return { canceled: false, selection: choices.shift() }; }
  }
  const source = fs.readFileSync(path.join(__dirname, '../behavior_pack/scripts/main.js'), 'utf8').replace(/^import .*;\s*$/gm, '');
  vm.runInNewContext(source, { world, system, ItemStack: class {}, ActionFormData: Form, console: { log() {} } });
  handlers.chatSend({ sender: player, message: '井戸の水位が気になる' });
  const afterChat = JSON.parse(brain).beliefs.well_water_low.strength;
  assert.ok(afterChat > 0);
  handlers.playerInteractWithEntity({ player, target: resident });
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(JSON.parse(brain).beliefs.well_water_low.strength > afterChat);
});
