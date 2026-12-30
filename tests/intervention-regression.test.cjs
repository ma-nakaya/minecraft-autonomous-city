const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function createWorld(residents = []) {
  const properties = new Map();
  const messages = [];
  const commands = [];
  let receive;
  const event = { subscribe() {} };
  const dimension = {
    getEntities: () => residents,
    runCommand: (command) => commands.push(command),
    runCommandAsync: async (command) => { commands.push(command); return { successCount: 1 }; },
  };
  const world = {
    afterEvents: new Proxy({}, { get: () => event }),
    getDynamicProperty: (key) => properties.get(key),
    setDynamicProperty: (key, value) => properties.set(key, value),
    getAbsoluteTime: () => 48000,
    getTimeOfDay: () => 0,
    getAllPlayers: () => [{ sendMessage: (message) => messages.push(message) }],
    getDimension: () => dimension,
  };
  const system = {
    currentTick: 42,
    afterEvents: { scriptEventReceive: { subscribe: (callback) => { receive = callback; } } },
    runInterval() {}, runTimeout() {},
  };
  const source = fs.readFileSync(path.join(__dirname, '../behavior_pack/scripts/main.js'), 'utf8')
    .replace(/^import .*;\s*$/gm, '');
  vm.runInNewContext(source, { world, system, ItemStack: class {}, ActionFormData: class {}, console: { log() {} } });
  return { properties, messages, commands, send: (id, message, sourceEntity) => receive({ id, message, sourceEntity }) };
}

test('tell delivers a player claim to the named resident without changing creation records', () => {
  let brain = JSON.stringify({ name: 'カイト', beliefs: {} });
  const resident = {
    getDynamicProperty: (key) => key === 'autocity:brain' ? brain : undefined,
    setDynamicProperty: (key, value) => { if (key === 'autocity:brain') brain = value; },
  };
  const game = createWorld([resident]);
  const ledger = JSON.stringify([{ id: 1, requester: '旅人', status: '受付' }]);
  game.properties.set('autocity:creation_ledger', ledger);
  const replies = [];
  const player = { typeId: 'minecraft:player', name: '旅人', sendMessage: (message) => replies.push(message) };
  game.send('autocity:tell', 'カイト 新しい橋の話', player);
  const claims = JSON.parse(game.properties.get('autocity:claims'));
  const claimId = Object.keys(claims).find((id) => claims[id].text === '新しい橋の話');
  assert.ok(claimId);
  assert.equal(claims[claimId].origin, 'player:旅人');
  const belief = JSON.parse(brain).beliefs[claimId];
  assert.equal(belief.strength, 0.85);
  assert.equal(belief.source, 'player:旅人');
  assert.deepEqual(belief.sourceChain, ['player:旅人']);
  assert.equal(replies.length, 1);
  assert.equal(game.properties.get('autocity:creation_ledger'), ledger);
  assert.deepEqual(game.commands, []);
});

test('set_event preserves the scheduled city override and intervention record', () => {
  const game = createWorld();
  const ledger = JSON.stringify([{ id: 1, requester: '旅人', status: '受付' }]);
  game.properties.set('autocity:creation_ledger', ledger);
  game.send('autocity:set_event', JSON.stringify({ mode: 'repair', note: '井戸修理' }));
  const city = JSON.parse(game.properties.get('autocity:city'));
  const entries = JSON.parse(game.properties.get('autocity:interventions'));
  assert.equal(city.pendingMode, 'repair');
  assert.equal(city.decidedDay, 2);
  assert.equal(city.eventOverride.note, '井戸修理');
  assert.equal(entries.at(-1).kind, 'set_event');
  assert.equal(entries.at(-1).payload.mode, 'repair');
  assert.ok(game.messages.some((message) => message.includes('set_event')));
  assert.equal(game.properties.get('autocity:creation_ledger'), ledger);
});

test('inject_claim records a claim and its intervention without running a setup command', () => {
  const game = createWorld();
  const ledger = JSON.stringify([{ id: 1, requester: '旅人', status: '受付' }]);
  game.properties.set('autocity:creation_ledger', ledger);
  game.send('autocity:inject_claim', JSON.stringify({ claimId: 'test_claim', text: '新しい情報', topic: 'safety' }));
  const claims = JSON.parse(game.properties.get('autocity:claims'));
  const entries = JSON.parse(game.properties.get('autocity:interventions'));
  assert.equal(claims.test_claim.text, '新しい情報');
  assert.equal(claims.test_claim.origin, 'Muse（メタAI）');
  assert.equal(entries.at(-1).kind, 'inject_claim');
  assert.deepEqual(entries.at(-1).payload.seededTo, []);
  assert.deepEqual([...game.properties.keys()].sort(), ['autocity:claims', 'autocity:creation_ledger', 'autocity:interventions']);
  assert.equal(game.properties.get('autocity:creation_ledger'), ledger);
  assert.deepEqual(game.commands, []);
});

test('remaining existing events retain their behavior without changing the creation ledger', async () => {
  const game = createWorld();
  const ledger = JSON.stringify([{ id: 1, requester: '旅人', status: '受付' }]);
  game.properties.set('autocity:creation_ledger', ledger);

  game.send('autocity:adjust_learning', JSON.stringify({ method: 'survive', action: 'step_up' }));
  const trial = JSON.parse(game.properties.get('autocity:trial'));
  assert.equal(trial.learning.survive.successes, 1);
  assert.equal(trial.history.at(-1).after, 2250);
  assert.equal(game.properties.get('autocity:creation_ledger'), ledger);

  game.send('autocity:dump_state', '');
  assert.equal(JSON.parse(game.properties.get('autocity:interventions')).at(-1).kind, 'dump_state');
  assert.ok(game.commands.some((command) => command.startsWith('say [autocity:dump_state]')));
  assert.equal(game.properties.get('autocity:creation_ledger'), ledger);

  const replies = [];
  game.send('autocity:tell', '不在の住民 話', { typeId: 'minecraft:player', name: '旅人', sendMessage: (message) => replies.push(message) });
  assert.equal(replies.length, 1);
  assert.equal(game.properties.get('autocity:creation_ledger'), ledger);

  game.send('autocity:setup', '');
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(game.properties.get('autocity:city_built'), true);
  assert.deepEqual(game.commands.filter((command) => command.startsWith('function ')), [
    'function setup', 'function setup_city2', 'function setup_dungeon', 'function setup_chapter1', 'function setup_freedom', 'function setup_lights',
  ]);
  assert.equal(JSON.parse(game.properties.get('autocity:interventions')).at(-1).kind, 'setup');
  assert.equal(game.properties.get('autocity:creation_ledger'), ledger);
});
