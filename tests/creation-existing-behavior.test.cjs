const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createWorld(withSettlement = false) {
  const properties = new Map();
  const messages = [];
  const intervals = new Map();
  let receive;
  let brain = JSON.stringify({ name: 'カイト', beliefs: { well_water_low: { strength: 0.8 } } });
  const resident = {
    getDynamicProperty: () => brain,
    setDynamicProperty: (_key, value) => { brain = value; },
  };
  const residents = [resident];
  if (withSettlement) {
    for (const name of ['アオイ', 'テツヤ', 'シオリ', 'メグ']) {
      const saved = JSON.stringify({ name, beliefs: { well_water_low: { strength: 0.8 }, creation_settlement_consent_1_1: { strength: 0.8 } } });
      residents.push({ getDynamicProperty: () => saved, setDynamicProperty() {} });
    }
    const saved = JSON.parse(brain);
    saved.beliefs.creation_settlement_consent_1_1 = { strength: 0.8 };
    brain = JSON.stringify(saved);
  }
  const signal = { subscribe() {} };
  const world = {
    afterEvents: new Proxy({}, { get: () => signal }),
    getDynamicProperty: (key) => properties.get(key),
    setDynamicProperty: (key, value) => properties.set(key, value),
    getAbsoluteTime: () => 12000,
    getTimeOfDay: () => 12000,
    getAllPlayers: () => [{ sendMessage: (message) => messages.push(message) }],
    getDimension: () => ({ getEntities: () => residents }),
  };
  const system = {
    currentTick: 42,
    afterEvents: { scriptEventReceive: { subscribe: (callback) => { receive = callback; } } },
    runInterval: (callback, ticks) => { intervals.set(ticks, callback); },
    runTimeout() {},
  };
  const source = fs.readFileSync(path.join(__dirname, '../behavior_pack/scripts/main.js'), 'utf8')
    .replace(/^import .*;\s*$/gm, '');
  vm.runInNewContext(source, { world, system, ItemStack: class {}, ActionFormData: class {}, console: { log() {} }, HttpRequestMethod: { Get: 'Get', Post: 'Post' }, HttpRequest: class { addHeader() {} }, http: { request: async () => ({ status: 202, body: '{}' }) } });
  return { properties, messages, intervals, readBrain: () => JSON.parse(brain), send: (id, message, sourceEntity) => receive({ id, message, sourceEntity }) };
}

test('夕方の定期集計は創造台帳の読み込み成否にかかわらず井戸の集計を保存する', () => {
  for (const succeeds of [true, false]) {
    const game = createWorld(succeeds);
    const ledger = succeeds ? JSON.stringify([{ id: 1, status: '合意', quote: { scale: 5, settlement: 'ハルノ' }, quoteRevision: 1 }]) : '{invalid';
    game.properties.set('autocity:creation_ledger', ledger);
    if (succeeds) game.properties.set('autocity:claims', JSON.stringify({ creation_settlement_consent_1_1: { creationRequestId: 1, quoteRevision: 1, settlement: 'ハルノ' } }));
    game.intervals.get(100)();
    const city = JSON.parse(game.properties.get('autocity:city'));
    assert.equal(city.pendingMode, 'repair');
    assert.equal(city.decidedDay, 0);
    assert.ok(game.messages.some((message) => message.includes(succeeds ? '5/5' : '1/1')));
    if (succeeds) assert.equal(JSON.parse(game.properties.get('autocity:creation_ledger'))[0].settlementConsent.supporting.length, 5);
    else assert.equal(game.properties.get('autocity:creation_ledger'), ledger);
  }
});

test('従来の話題は部分一致し創造依頼の同意は対象番号だけに一致する', () => {
  const game = createWorld();
  const claims = {
    well_water_low: { text: '井戸の水位が下がっている', topic: 'water', origin: 'カイト', keywords: ['水位'] },
    creation_consent_1_1: { text: '見積もり1', topic: 'safety', origin: '旅人', keywords: ['創造同意#1:1'], creationRequestId: 1, quoteRevision: 1 },
    creation_consent_1_10: { text: '見積もり10', topic: 'safety', origin: '旅人', keywords: ['創造同意#1:10'], creationRequestId: 1, quoteRevision: 10 },
  };
  game.properties.set('autocity:claims', JSON.stringify(claims));
  const player = { typeId: 'minecraft:player', name: '旅人', sendMessage() {} };
  game.send('autocity:tell', 'カイト 最近水位が気になる', player);
  let brain = game.readBrain();
  assert.ok(brain.beliefs.well_water_low.strength > 0.8);
  game.send('autocity:tell', 'カイト 創造同意#1:10', player);
  brain = game.readBrain();
  assert.ok(brain.beliefs.creation_consent_1_10.strength > 0);
  assert.equal(brain.beliefs.creation_consent_1_1, undefined);
});
