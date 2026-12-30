const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createGame(initial = [], failSave = false) {
  const props = new Map();
  if (initial.length) props.set('autocity:creation_ledger', JSON.stringify(initial));
  const messages = [];
  let signText = "";
  let failSign = false;
  let missingSign = false;
  let tick = 0;
  let xp = 50;
  let failChestSlot = -1;
  let failRestoreSlot = -1;
  let ignoreRestoreSlot = -1;
  let ignoreConsumptionSlot = -1;
  let failInventorySlot = -1;
  let failInventoryClear = false;
  let failItemMove = false;
  let failStorageClear = false;
  const chest = [{ typeId: 'minecraft:stone', amount: 5, clone() { return { ...this }; } }];
  const container = { size: 4, getItem: (slot) => chest[slot], setItem: (slot, item) => { if (slot === failChestSlot) { failChestSlot = -1; throw Error('chest failed'); } if (slot === failRestoreSlot && item && item.amount === 5) throw Error('restore failed'); if (slot === ignoreRestoreSlot && item && item.amount === 5) return; if (slot === ignoreConsumptionSlot && (!item || item.amount !== 5)) return; chest[slot] = item; } };
  const storedItems = [];
  const storage = { size: 4, getItem: (slot) => storedItems[slot], setItem: (slot, item) => { if (failStorageClear === 'ignore' && !item) return; if (failStorageClear && !item) throw Error('storage failed'); storedItems[slot] = item; }, moveItem: (from, to, dest) => { if (failItemMove === 'ignore') return; if (failItemMove === 'partial') { dest.setItem(to, storedItems[from]); throw Error('move failed'); } if (failItemMove) throw Error('move failed'); dest.setItem(to, storedItems[from]); storedItems[from] = undefined; } };
  let storageBlock = 'air';
  function runSetup() {
    const commands = fs.readFileSync(path.join(__dirname, '../behavior_pack/functions/setup.mcfunction'), 'utf8').split('\n');
    for (const command of commands) {
      const parts = command.trim().split(/\s+/);
      if (parts[0] === 'fill') {
        const [x1, y1, z1, x2, y2, z2] = parts.slice(1, 7).map(Number);
        if (x1 <= 3 && x2 >= 3 && y1 <= 64 && y2 >= 64 && z1 <= 16 && z2 >= 16) { storageBlock = parts[7]; storedItems.length = 0; }
      } else if (parts[0] === 'setblock' && parts[1] === '3' && parts[2] === '64' && parts[3] === '16') {
        storageBlock = parts[4]; storedItems.length = 0;
      } else if (command.trim() === 'function setup_creation') {
        const creation = fs.readFileSync(path.join(__dirname, '../behavior_pack/functions/setup_creation.mcfunction'), 'utf8');
        if (storageBlock === 'air' && creation.split('\n').includes('execute if block 3 64 16 air run setblock 3 64 16 barrel')) storageBlock = 'barrel';
      }
    }
  }
  const residents = [];
  let receive;
  const event = { subscribe() {} };
  const world = {
    afterEvents: new Proxy({}, { get: () => event }),
    getDimension: () => ({ getEntities: () => residents, runCommand() {}, runCommandAsync: async (command) => { if (command === 'function setup') runSetup(); return { successCount: 1 }; }, getBlock: (spot) => spot.x === 2 && missingSign ? undefined : ({ getComponent: (name) => name === 'minecraft:inventory' && (spot.x === 1 || (spot.x === 3 && spot.z === 16)) ? { container: spot.x === 1 ? container : storage } : { setText: (text) => { if (failSign === true) throw Error('sign failed'); if (failSign === 'limit' && text.length > 512) throw Error('sign too long'); signText = text; } } }) }),
    getAbsoluteTime: () => tick,
    getTimeOfDay: () => tick % 24000,
    getAllPlayers: () => [{ sendMessage: (m) => messages.push(m) }],
    getDynamicProperty: (key) => props.get(key),
    setDynamicProperty: (key, value) => { if (failSave === true || (typeof failSave === 'function' && failSave(key, value)) || (failSave === 'start' && key === 'autocity:creation_ledger' && JSON.parse(value).some((entry) => entry.status === '工事中')) || (failSave === 'refund_complete' && key === 'autocity:creation_ledger' && JSON.parse(value).some((entry) => entry.cancellationRequest?.materialRefund?.status === '返却済み'))) throw Error('save failed'); props.set(key, value); },
  };
  const system = { afterEvents: { scriptEventReceive: { subscribe: (f) => { receive = f; } } }, runInterval() {}, runTimeout() {} };
  const source = fs.readFileSync(path.join(__dirname, '../behavior_pack/scripts/main.js'), 'utf8').replace(/^import .*;\s*$/gm, '');
  const context = { world, system, ItemStack: class { constructor(typeId, amount) { this.typeId = typeId; this.amount = amount; this.maxAmount = 64; } }, ActionFormData: class {}, console: { log() {} } };
  vm.runInNewContext(source, context);
  const inventory = [{ typeId: 'minecraft:iron_pickaxe', amount: 1, nameTag: '古い道具', clone() { return { ...this }; } }];
  const player = { typeId: 'minecraft:player', name: '旅人', sendMessage: (m) => messages.push(m), getComponent: () => ({ container: { size: 4, getItem: (slot) => inventory[slot], setItem: (slot, item) => { if (slot === failInventorySlot || (failInventoryClear && !item)) throw Error('inventory failed'); inventory[slot] = item; } } }), getTotalXp: () => xp, addExperience: (value) => { xp += value; } };
  return { reservedSkillSlots: context.creationReservedSkillSlots, runSetup, getStorageBlock: () => storageBlock, setupEvent: () => receive({ id: 'autocity:setup', message: '' }), evening: () => context.eveningDecision(residents), injectClaim: (data) => receive({ id: 'autocity:inject_claim', message: JSON.stringify(data) }), props, messages, chest, inventory, storedItems, failItemMove: (value) => { failItemMove = value; }, failStorageClear: (value) => { failStorageClear = value; }, isCreationItemChest: context.isCreationItemChest, creationItemUnchanged: context.creationItemUnchanged, creationSettlement: context.creationSettlement, addResident: (name) => { let brain = JSON.stringify({ name, beliefs: {}, interests: { safety: 1 } }); const entity = { typeId: 'autocity:resident', getDynamicProperty: () => brain, setDynamicProperty: (_key, value) => { brain = value; } }; residents.push(entity); return entity; }, tell: (message) => receive({ id: 'autocity:tell', message, sourceEntity: player }), maintenanceActor: context.creationMaintenanceActor, validateSkillSlot: context.validateCreationSkillSlot, getXp: () => xp, setXp: (value) => { xp = value; }, failChest: (slot) => { failChestSlot = slot; }, failInventory: (slot) => { failInventorySlot = slot; }, failInventoryClear: (value) => { failInventoryClear = value; }, failRestore: (slot) => { failRestoreSlot = slot; }, ignoreRestore: (slot) => { ignoreRestoreSlot = slot; }, ignoreConsumption: (slot) => { ignoreConsumptionSlot = slot; }, setTick: (value) => { tick = value; }, setSaveFailure: (value) => { failSave = value; }, getSign: () => signText, setSignFailure: (value) => { failSign = value; }, setSignMissing: (value) => { missingSign = value; }, send: (data, sourceEntity = player, extra = {}) => receive({ id: 'autocity:creation', message: JSON.stringify(data), sourceEntity, ...extra }) };
}
const completedUsage = (game, id) => (JSON.parse(game.props.get('autocity:creation_ledger') || '[]').find((entry) => entry.id === id)?.payment?.materials || []).map((item) => ({ ...item }));
const request = (purpose) => ({ action: 'request', kind: 'construction', description: '橋', location: '川', purpose, scope: '川幅' });

test('進行中の返却対象とスキル依頼の枠を依頼ごとに重複せず数える', () => {
  const reserved = createGame().reservedSkillSlots;
  const records = [
    { id: 1, requester: '旅人', kind: 'construction', status: '工事中', surrendered: { skillId: 10 } },
    { id: 2, requester: '旅人', kind: 'skill', status: '工事中', surrendered: { skillId: 11 }, surrenderedSkill: { skillId: 12 } },
    { id: 3, requester: '旅人', kind: 'skill', status: '完成', surrenderedSkill: { skillId: 13 } },
    { id: 4, requester: '他人', kind: 'skill', status: '工事中' },
  ];
  assert.equal(reserved(records, '旅人', 0), 3);
  assert.equal(reserved(records, '旅人', 2), 1);
  records[1].cancellationRequest = { skillRefund: { skillIds: [11, 12] } };
  assert.equal(reserved(records, '旅人', 0), 2);
});

test('同意対象の集落は明示値を優先し、旧ハルノ依頼だけ場所を使う', () => {
  const settlement = createGame().creationSettlement;
  assert.equal(settlement({ location: '広場', quote: { settlement: 'ハルノ' } }), 'ハルノ');
  assert.equal(settlement({ location: 'ハルノ', quote: { settlement: '別の集落' } }), '別の集落');
  assert.equal(settlement({ location: 'ハルノ', quote: {} }), 'ハルノ');
  assert.equal(settlement({ location: '広場', quote: {} }), undefined);
});

test('第5規模では別集落の支持と無効な集落指定を同意に使わない', () => {
  const game = createGame();
  for (const name of ['アオイ', 'テツヤ', 'シオリ', 'カイト', 'メグ', 'ソウタ', 'リツ', 'ダイチ']) game.addResident(name);
  game.send({ ...request('集落の識別'), location: '広場' });
  const q = { ...quote, scale: 5, settlement: 'ハルノ', axes: [{ name: '影響', scale: 5 }], emeralds: 1, experience: 1, days: 90, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  for (const invalid of ['', 5]) {
    game.send({ action: 'quote', id: 1, quote: { ...q, settlement: invalid } }, null);
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '受付');
  }
  game.send({ action: 'quote', id: 1, quote: q }, null);
  game.send({ action: 'select_surrender', id: 1, slot: 0 });
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
  for (const name of ['アオイ', 'テツヤ', 'シオリ', 'カイト', 'メグ']) for (let i = 0; i < 4; i++) game.tell(`${name} 集落同意#1:1`);
  const claims = JSON.parse(game.props.get('autocity:claims'));
  claims.creation_settlement_consent_1_1.settlement = '別の集落';
  game.props.set('autocity:claims', JSON.stringify(claims));
  game.setTick(12000); game.evening();
  let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.location, '広場');
  assert.equal(entry.quote.settlement, 'ハルノ');
  assert.equal(entry.settlementConsent, undefined);
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1 };
  game.send({ action: 'start', id: 1, slot: 0 });
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '合意');
  assert.equal(game.chest[0].amount, 5);
  assert.equal(game.getXp(), 50);
  assert.equal(game.inventory[0].typeId, 'minecraft:iron_pickaxe');
});

test('明示した未対応集落は場所がハルノでも同意未確認のまま', () => {
  const game = createGame();
  game.send({ ...request('他集落'), location: 'ハルノ' });
  const q = { ...quote, scale: 5, settlement: '別の集落', axes: [{ name: '影響', scale: 5 }], emeralds: 1, experience: 1, days: 90, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: q }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'request_consent', id: 1 });
  const claims = JSON.parse(game.props.get('autocity:claims'));
  assert.equal(claims.creation_settlement_consent_1_1, undefined);
  assert.ok(game.messages.some((message) => message.includes('対象集落の同意は確認できません')));
  game.send({ action: 'start', id: 1 });
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '合意');
  assert.equal(entry.quote.settlement, '別の集落');
  assert.equal(game.chest[0].amount, 5);
});

test('完成時の未使用材料は本人が一度だけ返却を受ける', () => {
  const game = createGame();
  game.chest[0].amount = 10;
  game.send(request('完成時の材料'));
  game.send({ action: 'quote', id: 1, quote: { ...quote, materials: [{ typeId: 'minecraft:stone', amount: 10 }] } }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  game.setTick(24000);
  game.send({ action: 'complete', id: 1, note: '未確認' }, null);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '工事中');
  game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: [{ typeId: 'minecraft:stone', amount: 3 }] }, null);
  let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '完成');
  assert.equal(entry.completion.usageConfirmation.usedMaterials[0].amount, 3);
  for (let i = 0; i < 4; i++) game.inventory[i] = { typeId: 'minecraft:dirt', amount: 1 };
  game.send({ action: 'refund_complete_materials', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].completion.materialRefund, undefined);
  game.inventory[2] = undefined;
  game.send({ action: 'refund_complete_materials', id: 1 }, { typeId: 'minecraft:player', name: '他人', sendMessage() {} });
  assert.equal(game.inventory[2], undefined);
  game.send({ action: 'refund_complete_materials', id: 1 });
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.completion.materialRefund.status, '返却済み');
  assert.equal(entry.completion.materialRefund.materials[0].amount, 7);
  assert.equal(game.inventory[2].amount, 7);
  game.send({ action: 'refund_complete_materials', id: 1 });
  assert.equal(game.inventory[2].amount, 7);
});

test('完成時の材料返却が失敗したら取り消して再試行でき、全量使用なら返却量は0', () => {
  for (const used of [3, 10]) {
    const game = createGame(); game.chest[0].amount = 10;
    game.send(request(`完成材料${used}`));
    game.send({ action: 'quote', id: 1, quote: { ...quote, materials: [{ typeId: 'minecraft:stone', amount: 10 }] } }, null);
    game.send({ action: 'agree', id: 1 }); game.send({ action: 'start', id: 1 }); game.setTick(24000);
    game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: [{ typeId: 'minecraft:stone', amount: used }] }, null);
    if (used === 3) {
      game.failInventory(1);
      game.send({ action: 'refund_complete_materials', id: 1 });
      assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].completion.materialRefund, undefined);
      assert.equal(game.inventory[1], undefined);
      game.failInventory(-1);
    }
    game.send({ action: 'refund_complete_materials', id: 1 });
    const refund = JSON.parse(game.props.get('autocity:creation_ledger'))[0].completion.materialRefund;
    assert.equal(refund.status, '返却済み'); assert.equal(refund.materials[0].amount, 10 - used);
  }
});

test('完成記録に紐づく修理は元より1段低い規模で受け付ける', () => {
  const original = { id: 1, kind: 'construction', requester: '旅人', status: '完成', location: '川', purpose: '橋の維持', quote: { scale: 2 } };
  const game = createGame([original]);
  game.send({ ...request('橋の維持'), repairOf: 1, damageCause: 'natural' });
  let entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[1].repair.originalId, 1);
  game.send({ action: 'quote', id: 2, quote: { ...quote, scale: 2, axes: [{ name: '範囲', scale: 2 }], emeralds: 1, experience: 1, days: 1 } }, null);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[1].status, '受付');
  game.send({ action: 'quote', id: 2, quote }, null);
  game.send({ action: 'agree', id: 2 });
  game.send({ action: 'start', id: 2 });
  game.setTick(24000);
  game.send({ action: 'complete', id: 2, note: '修理完了', usedMaterials: completedUsage(game, 2) }, null);
  entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[0].status, '完成');
  assert.equal(entries[1].status, '完成');
  assert.equal(entries[1].quote.scale, 1);
});

test('品物の一致確認は数量とスタック可能性を共に検証する', () => {
  const unchanged = createGame().creationItemUnchanged;
  const before = { amount: 1, isStackableWith: (other) => other.typeId === 'minecraft:stone' };
  assert.equal(unchanged(before, { typeId: 'minecraft:stone', amount: 1 }), true);
  assert.equal(unchanged(before, { typeId: 'minecraft:stone', amount: 2 }), false);
  assert.equal(unchanged(before, { typeId: 'minecraft:dirt', amount: 1 }), false);
  assert.equal(unchanged(before, undefined), false);
  assert.equal(unchanged({ amount: 1, isStackableWith: () => false }, { amount: 1 }), false);
});

test('品物保管箱の位置とディメンションを識別する', () => {
  const isChest = createGame().isCreationItemChest;
  assert.equal(isChest({ dimension: { id: 'minecraft:overworld' }, location: { x: 3, y: 64, z: 16 } }), true);
  assert.equal(isChest({ dimension: { id: 'minecraft:nether' }, location: { x: 3, y: 64, z: 16 } }), false);
  assert.equal(isChest({ dimension: { id: 'minecraft:overworld' }, location: { x: 3, y: 64, z: 15 } }), false);
  assert.equal(isChest({ dimension: { id: 'minecraft:overworld' }, location: { x: 1, y: 64, z: 15 } }), false);
});

test('維持担当の送信元はプレイヤーか登録済み住民を識別する', () => {
  const game = createGame();
  const resident = game.addResident('カイト');
  assert.equal(game.maintenanceActor({ typeId: 'minecraft:player', name: '旅人' }), '旅人');
  assert.equal(game.maintenanceActor(resident), 'カイト');
  assert.equal(game.maintenanceActor({ typeId: 'autocity:resident', getDynamicProperty: () => JSON.stringify({ name: 'カイト' }) }), null);
  assert.equal(game.maintenanceActor(null), null);
});

test('受付は別台帳に通し番号で記録し、保存済みの記録を維持する', () => {
  const game = createGame();
  game.send(request('通行'));
  const first = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  game.send(request('水路'));
  const records = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.deepEqual(records.map((entry) => entry.id), [1, 2]);
  assert.deepEqual(records[0], first);
  game.send({ action: 'view', id: 1 });
  assert.ok(game.messages.at(-1).includes('通行'));
  assert.equal(game.props.has('autocity:interventions'), false);
});

test('同じ場所と目的の追加は一件に合算し、再見積もりで差額を提示する', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ ...request('通行'), description: '橋の延長' });
  let records = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(records.length, 1);
  assert.equal(records[0].parts.length, 2);
  assert.equal(records[0].agreement, null);
  assert.ok(game.getSign().includes('再見積もり待ち'));
  game.send({ action: 'quote', id: 1, quote: { ...quote, materials: [{ typeId: 'minecraft:stone', amount: 7 }] } }, null);
  records = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(records[0].quote.difference.materials[0].amount, 3);
  assert.ok(game.messages.some((message) => message.includes('difference')));
});

test('取消後の同じ目的の再依頼は新番号で保存し、その後の追加は再依頼に合算する', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'cancel', id: 1 });
  const cancelled = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(cancelled.status, '取消');
  game.send(request('通行'));
  game.send({ action: 'quote', id: 2, quote }, null);
  game.send({ action: 'agree', id: 2 });
  game.send({ ...request('通行'), description: '橋の延長' });
  const records = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(records.length, 2);
  assert.deepEqual(records[0], cancelled);
  assert.equal(records[1].id, 2);
  assert.equal(records[1].status, '受付');
  assert.equal(records[1].parts.length, 2);
  assert.equal(records[1].agreement, null);
  assert.equal(records[1].quote, null);
  assert.ok(records[1].previousQuote);
});

test('本人以外の依頼は受け付けない', () => {
  const game = createGame();
  game.send(request('水路'), { typeId: 'minecraft:command_block' });
  assert.equal(game.props.has('autocity:creation_ledger'), false);
});

test('台帳の保存に失敗すると受付成功を表示しない', () => {
  const game = createGame([], true);
  game.send(request('通行'));
  assert.equal(game.props.has('autocity:creation_ledger'), false);
  assert.ok(!game.messages.some((message) => message.includes('受け付けました')));
});

test('保存済みの二件を保ったまま次の番号を割り当てる', () => {
  const existing = [
    { id: 1, location: '森', purpose: '休憩', description: '小屋' },
    { id: 2, location: '浜', purpose: '停泊', description: '桟橋' },
  ];
  const game = createGame(existing);
  game.send(request('通行'));
  const records = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.deepEqual(records.slice(0, 2), existing);
  assert.equal(records[2].id, 3);
});

test('保存済みの依頼とは別の場所と目的を新しい番号で受け付ける', () => {
  const existing = { id: 1, location: '森', purpose: '休憩', description: '小屋' };
  const game = createGame([existing]);
  game.send(request('通行'));
  const records = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.deepEqual(records[0], existing);
  assert.equal(records.length, 2);
  assert.equal(records[1].id, 2);
  assert.equal(records[1].location, '川');
  assert.equal(records[1].purpose, '通行');
});

const quote = { scale: 1, axes: [{ name: '範囲', scale: 1 }], materials: [{ typeId: 'minecraft:stone', amount: 4 }], emeralds: 0, experience: 0, days: 0.5, maintenance: '', ownership: '旅人', shared: false, surrender: false };

function readSignPages(game, id) {
  const first = game.getSign();
  const header = first.split('\n', 1)[0];
  const match = header.match(/ (\d+)\/(\d+)$/);
  assert.ok(match);
  assert.equal(Number(match[1]), 1);
  const total = Number(match[2]);
  const pages = [];
  for (let page = 1; page <= total; page++) {
    game.send({ action: 'publish', id, page });
    const sign = game.getSign();
    assert.ok(sign.length <= 512);
    assert.match(sign.split('\n', 1)[0], new RegExp(` #${id} .* ${page}/${total}$`));
    pages.push(sign.slice(sign.indexOf('\n') + 1));
  }
  return pages.join('');
}

test('長文の見積もり・完成・維持履歴・拒否・取消は全ページを再掲できる', () => {
  const game = createGame();
  game.setSignFailure('limit');
  const longText = '情報😀'.repeat(150);
  game.send(request('全ページ'));
  game.send({ action: 'quote', id: 1, quote: { ...quote, axes: [{ name: longText, scale: 1 }] } }, null);
  let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(readSignPages(game, 1), JSON.stringify(entry.quote));
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  game.setTick(12000);
  game.send({ action: 'complete', id: 1, note: longText, usedMaterials: completedUsage(game, 1) }, null);
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(readSignPages(game, 1), JSON.stringify(entry));
  entry.maintenanceHandoffs = [{ note: longText }];
  game.props.set('autocity:creation_ledger', JSON.stringify([entry]));
  game.send({ action: 'publish', id: 1 });
  assert.equal(readSignPages(game, 1), JSON.stringify(entry));
  game.send(request('拒否ページ'));
  game.send({ action: 'reject', id: 2, reason: longText }, null);
  assert.equal(readSignPages(game, 2), `拒否: ${longText}`);
  game.send(request('取消ページ'));
  game.send({ action: 'cancel', id: 3 });
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[2];
  assert.equal(readSignPages(game, 3), JSON.stringify(entry));
  const before = game.getSign();
  for (const page of [0, -1, 1.5, 99999, '2']) {
    game.send({ action: 'publish', id: 3, page });
    assert.equal(game.getSign(), before);
  }
});

test('長い見積もりは看板の失敗後も保存され復旧後に全ページを再掲できる', () => {
  const game = createGame();
  game.send(request('長文の再掲'));
  game.setSignFailure(true);
  game.send({ action: 'quote', id: 1, quote: { ...quote, axes: [{ name: '根拠'.repeat(300), scale: 1 }] } }, null);
  const saved = game.props.get('autocity:creation_ledger');
  const entry = JSON.parse(saved)[0];
  assert.equal(entry.status, '見積もり');
  assert.ok(game.messages.some((message) => message.includes('看板の更新に失敗')));
  game.setSignFailure('limit');
  game.send({ action: 'publish', id: 1 });
  assert.equal(readSignPages(game, 1), JSON.stringify(entry.quote));
  assert.equal(game.props.get('autocity:creation_ledger'), saved);
});

test('長い見積もりの通知は保存された根拠と対価をチャットへ届ける', () => {
  const game = createGame();
  game.send(request('見積もり通知'));
  const longAxis = '根拠'.repeat(300);
  game.send({ action: 'quote', id: 1, quote: { ...quote, axes: [{ name: longAxis, scale: 1 }] } }, null);
  const saved = JSON.parse(game.props.get('autocity:creation_ledger'))[0].quote;
  const notification = game.messages.find((message) => message.includes('依頼 1 見積もり: '));
  assert.ok(notification);
  assert.deepEqual(JSON.parse(notification.slice(notification.indexOf('{'))), saved);
  assert.equal(saved.axes[0].name, longAxis);
  assert.equal(saved.materials[0].amount, 4);
});

test('長い見積もりも看板に掲示でき、台帳から全内容を閲覧できる', () => {
  const game = createGame();
  game.setSignFailure('limit');
  game.send(request('長い見積もり'));
  const longAxis = '長'.repeat(520);
  game.send({ action: 'quote', id: 1, quote: { ...quote, axes: [{ name: longAxis, scale: 1 }] } }, null);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '見積もり');
  assert.ok(game.getSign().includes('#1'));
  game.send({ action: 'view', id: 1 });
  assert.ok(game.messages.at(-1).includes(longAxis));
  game.send({ action: 'publish', id: 1 });
  assert.ok(game.getSign().includes('#1'));
});

test('長い完成記録は台帳に残り、看板に掲示できる', () => {
  const game = createGame();
  game.send(request('長い完成記録'));
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  game.setTick(12000);
  game.setSignFailure('limit');
  const note = '完成内容'.repeat(140);
  game.send({ action: 'complete', id: 1, note, usedMaterials: completedUsage(game, 1) }, null);
  const saved = game.props.get('autocity:creation_ledger');
  const entry = JSON.parse(saved)[0];
  assert.equal(entry.status, '完成');
  assert.equal(entry.progress.at(-1).note, note);
  game.send({ action: 'view', id: 1 });
  assert.ok(game.messages.at(-1).includes(note));
  assert.ok(game.getSign().includes('完成'));
  assert.ok(game.getSign().length <= 512);
  game.send({ action: 'publish', id: 1 });
  assert.ok(game.getSign().includes('完成'));
  assert.equal(game.props.get('autocity:creation_ledger'), saved);
});

test('長い拒否理由も保存後に看板へ再掲できる', () => {
  const game = createGame();
  game.send(request('長い拒否理由'));
  game.setSignFailure('limit');
  const reason = '影響範囲'.repeat(140);
  game.send({ action: 'reject', id: 1, reason }, null);
  const saved = game.props.get('autocity:creation_ledger');
  const entry = JSON.parse(saved)[0];
  assert.equal(entry.status, '拒否');
  assert.equal(entry.rejection.reason, reason);
  game.send({ action: 'view', id: 1 });
  assert.ok(game.messages.at(-1).includes(reason));
  assert.ok(game.getSign().includes('拒否'));
  assert.ok(game.getSign().length <= 512);
  game.send({ action: 'publish', id: 1 });
  assert.ok(game.getSign().includes('拒否'));
  assert.equal(game.props.get('autocity:creation_ledger'), saved);
});

test('構築とスキルは本人の合意と納入を経ずに着手・完成できない', () => {
  for (const kind of ['construction', 'skill']) {
    const game = createGame();
    game.send({ ...request(`未合意 ${kind}`), kind });
    game.send({ action: 'quote', id: 1, quote }, null);
    const quoted = game.props.get('autocity:creation_ledger');
    game.send({ action: 'start', id: 1 });
    game.setTick(12000);
    game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: [{ typeId: 'minecraft:stone', amount: 4 }] }, null);
    assert.equal(game.props.get('autocity:creation_ledger'), quoted);
    assert.equal(game.chest[0].amount, 5);
    assert.equal(game.getXp(), 50);

    game.send({ action: 'agree', id: 1 });
    game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: [{ typeId: 'minecraft:stone', amount: 4 }] }, null);
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
    assert.equal(game.chest[0].amount, 5);
    game.send({ action: 'start', id: 1 });
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '工事中');
    assert.equal(game.chest[0].amount, 1);
    game.setTick(24000);
    game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '完成');
  }
});

test('保管箱は掲示板の柵と別の座標に設置する', () => {
  const setup = fs.readFileSync(path.join(__dirname, '../behavior_pack/functions/setup.mcfunction'), 'utf8');
  const creation = fs.readFileSync(path.join(__dirname, '../behavior_pack/functions/setup_creation.mcfunction'), 'utf8');
  assert.match(setup, /setblock 3 64 15 oak_fence/);
  assert.match(creation, /execute if block 3 64 16 air run setblock 3 64 16 barrel/);
  assert.doesNotMatch(creation, /setblock 3 64 15 barrel/);
});

test('街の初期化は保管箱だけを除き元の空間を整地する', () => {
  const setup = fs.readFileSync(path.join(__dirname, '../behavior_pack/functions/setup.mcfunction'), 'utf8');
  const clearing = setup.split('\n').filter((line) => /^fill .* air$/.test(line)).map((line) => {
    const values = line.split(' ').slice(1, 7).map(Number);
    return ([x, y, z]) => x >= values[0] && x <= values[3] && y >= values[1] && y <= values[4] && z >= values[2] && z <= values[5];
  });
  for (let x = -18; x <= 36; x++) for (let y = 64; y <= 80; y++) for (let z = -18; z <= 36; z++) {
    assert.equal(clearing.some((contains) => contains([x, y, z])), !(x === 3 && y === 64 && z === 16), `${x},${y},${z}`);
  }
});

test('使用済み品物と完成時の保存失敗は削除を確認できた場合だけ再開する', () => {
  for (const action of ['refund_cancel_item', 'complete']) {
    for (const failure of ['storage', 'save']) {
      const entry = {
        id: 1, kind: 'construction', requester: '旅人', status: '工事中',
        quote, payment: { materials: [], emeralds: 0, experience: 0 }, startedAt: 0,
        surrendered: { typeId: 'minecraft:iron_pickaxe', name: '原品', amount: 1, by: '旅人', storageSlot: 0 },
        ...(action === 'refund_cancel_item' ? { cancellationRequest: { usageConfirmation: {}, itemConfirmation: { used: true }, materialRefund: { status: '返却済み' } } } : {}),
      };
      const game = createGame([entry]);
      game.storedItems[0] = { typeId: 'minecraft:iron_pickaxe', amount: 1, nameTag: '原品', isStackableWith() { return false; } };
      game.inventory[0] = undefined;
      game.setTick(24000);
      if (failure === 'storage') game.failStorageClear(true);
      else game.setSaveFailure((key, value) => key === 'autocity:creation_ledger' && JSON.parse(value).some((item) =>
        action === 'complete' ? item.status === '完成' : item.cancellationRequest?.itemRefund?.status === '使用済み'));
      game.send({ action, id: 1, note: '完成', ...(action === 'complete' ? { usedMaterials: completedUsage(game, 1) } : {}) }, action === 'complete' ? null : undefined);
      let current = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
      assert.equal(current.status, '工事中');
      assert.equal(action === 'complete' ? current.surrendered.disposal : current.cancellationRequest.itemRefund.status, '処理中');
      assert.equal(Boolean(game.storedItems[0]), failure === 'storage');
      assert.equal(game.inventory[0], undefined);
      game.failStorageClear(false); game.setSaveFailure(false);
      if (failure === 'save') {
        const before = game.props.get('autocity:creation_ledger');
        const restarted = createGame(JSON.parse(before));
        restarted.setTick(24000);
        restarted.send({ action, id: 1, note: '再起動後', ...(action === 'complete' ? { usedMaterials: completedUsage(restarted, 1) } : {}) }, action === 'complete' ? null : undefined);
        assert.equal(restarted.props.get('autocity:creation_ledger'), before);
        game.setSaveFailure(true);
        game.send({ action, id: 1, note: '保存がまだ失敗' }, action === 'complete' ? null : undefined);
        assert.equal(game.props.get('autocity:creation_ledger'), before);
        game.setSaveFailure(false);
        game.send({ action, id: 1, note: '他人' }, { typeId: 'minecraft:player', name: '他人', sendMessage() {} });
        assert.equal(game.props.get('autocity:creation_ledger'), before);
        game.storedItems[0] = { typeId: 'minecraft:dirt', amount: 1 };
        game.send({ action, id: 1, note: '別の品物' }, action === 'complete' ? null : undefined);
        assert.equal(game.props.get('autocity:creation_ledger'), before);
        assert.equal(game.storedItems[0].typeId, 'minecraft:dirt');
        game.storedItems[0] = undefined;
      }
      game.send({ action, id: 1, note: '再試行', ...(action === 'complete' ? { usedMaterials: completedUsage(game, 1) } : {}) }, action === 'complete' ? null : undefined);
      game.send({ action: 'finish_cancel', id: 1 });
      current = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
      assert.equal(current.status, failure === 'save' ? (action === 'complete' ? '完成' : '取消') : '工事中');
      assert.equal(action === 'complete' ? current.surrendered.disposal : current.cancellationRequest.itemRefund.status, failure === 'save' ? (action === 'complete' ? '完了' : '使用済み') : '処理中');
      if (failure === 'save' && action === 'complete') assert.equal(current.progress.at(-1).note, '完成');
      assert.equal(Boolean(game.storedItems[0]), failure === 'storage');
      assert.equal(game.inventory[0], undefined);
    }
  }
});

test('実際の受付から品物の削除後の保存失敗を回復し完成または取消を記録する', () => {
  for (const action of ['complete', 'refund_cancel_item']) {
    const game = createGame();
    const resident = game.addResident('カイト');
    game.inventory[0].customData = '本人の品';
    game.send(request(`保存回復 ${action}`));
    const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
    game.send({ action: 'quote', id: 1, quote: q }, null);
    game.send({ action: 'select_surrender', id: 1, slot: 0 });
    game.send({ action: 'agree', id: 1 });
    game.send({ action: 'request_consent', id: 1 });
    for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
    game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
    game.send({ action: 'start', id: 1, slot: 0 });
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '工事中');
    assert.equal(game.storedItems[0].customData, '本人の品');
    if (action === 'refund_cancel_item') {
      game.send({ action: 'cancel', id: 1 });
      game.send({ action: 'confirm_cancel_usage', id: 1, note: '取消時点', usedMaterials: [{ typeId: 'minecraft:stone', amount: 0 }], usedPayment: { emeralds: 0, experience: 0 } }, null);
      game.send({ action: 'refund_cancel_materials', id: 1 });
      game.send({ action: 'refund_cancel_payment', id: 1 });
      game.send({ action: 'confirm_cancel_item', id: 1, used: true }, null);
    }
    game.setTick(7 * 24000);
    game.setSaveFailure((key, value) => key === 'autocity:creation_ledger' && JSON.parse(value).some((entry) => action === 'complete' ? entry.status === '完成' : entry.cancellationRequest?.itemRefund?.status === '使用済み'));
    const requestAction = { action, id: 1, note: '最初の完成報告', ...(action === 'complete' ? { usedMaterials: completedUsage(game, 1) } : {}) };
    game.send(requestAction, action === 'complete' ? null : undefined);
    const pending = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
    assert.equal(pending.status, '工事中');
    assert.equal(game.storedItems[0], undefined);
    game.setSaveFailure(false);
    if (action === 'complete') {
      const brain = resident.getDynamicProperty('autocity:brain');
      const withdrawn = JSON.parse(brain);
      withdrawn.beliefs.creation_consent_1_1.strength = 0;
      resident.setDynamicProperty('autocity:brain', JSON.stringify(withdrawn));
      game.send(requestAction, null);
      assert.deepEqual(JSON.parse(game.props.get('autocity:creation_ledger'))[0], pending);
      resident.setDynamicProperty('autocity:brain', brain);
    }
    game.send(requestAction, action === 'complete' ? null : undefined);
    if (action === 'refund_cancel_item') game.send({ action: 'finish_cancel', id: 1 });
    const result = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
    assert.equal(result.status, action === 'complete' ? '完成' : '取消');
    assert.equal(action === 'complete' ? result.surrendered.disposal : result.cancellationRequest.itemRefund.status, action === 'complete' ? '完了' : '使用済み');
    assert.equal(result.surrendered.typeId, 'minecraft:iron_pickaxe');
    assert.equal(game.storedItems[0], undefined);
    assert.equal(game.inventory.some((item) => item?.customData === '本人の品'), false);
    game.send({ action: 'view', id: 1 });
    assert.ok(game.messages.at(-1).includes(action === 'complete' ? '完成' : '取消'));
    assert.ok(game.getSign().includes(action === 'complete' ? '完成' : '取消'));
    game.send(requestAction, action === 'complete' ? null : undefined);
    assert.deepEqual(JSON.parse(game.props.get('autocity:creation_ledger'))[0], result);
  }
});

test('品物処理後に同じ依頼が変更された場合は古い記録で上書きしない', () => {
  for (const action of ['complete', 'refund_cancel_item']) {
    const entry = { id: 1, kind: 'construction', requester: '旅人', status: '工事中', quote,
      payment: { materials: [], emeralds: 0, experience: 0 }, startedAt: 0,
      surrendered: { typeId: 'minecraft:stone', name: '', amount: 1, by: '旅人', storageSlot: 0 },
      ...(action === 'refund_cancel_item' ? { cancellationRequest: { usageConfirmation: {}, itemConfirmation: { used: true }, materialRefund: { status: '返却済み' } } } : {}) };
    const game = createGame([entry]);
    game.storedItems[0] = { typeId: 'minecraft:stone', amount: 1 };
    game.setTick(24000);
    game.setSaveFailure((key, value) => key === 'autocity:creation_ledger' && JSON.parse(value).some((item) => action === 'complete' ? item.status === '完成' : item.cancellationRequest?.itemRefund?.status === '使用済み'));
    game.send({ action, id: 1, note: '報告', ...(action === 'complete' ? { usedMaterials: [] } : {}) }, action === 'complete' ? null : undefined);
    game.setSaveFailure(false);
    const records = JSON.parse(game.props.get('autocity:creation_ledger'));
    records[0].description = '変更された依頼';
    const changed = JSON.stringify(records);
    game.props.set('autocity:creation_ledger', changed);
    game.send({ action, id: 1, note: '再試行', ...(action === 'complete' ? { usedMaterials: [] } : {}) }, action === 'complete' ? null : undefined);
    assert.equal(game.props.get('autocity:creation_ledger'), changed);
    assert.equal(game.storedItems[0], undefined);
  }
});

test('保管品が処理直後も一致する場合は失敗後に再試行できる', () => {
  for (const failure of [true, 'ignore']) for (const action of ['refund_cancel_item', 'complete']) for (const used of (action === 'complete' ? [true] : [true, false])) {
    const entry = {
      id: 1, kind: 'construction', requester: '旅人', status: '工事中', quote,
      payment: { materials: [], emeralds: 0, experience: 0 }, startedAt: 0,
      surrendered: { typeId: 'minecraft:stone', name: '', amount: 1, by: '旅人', storageSlot: 0 },
      ...(action === 'refund_cancel_item' ? { cancellationRequest: { usageConfirmation: {}, itemConfirmation: { used }, materialRefund: { status: '返却済み' } } } : {}),
    };
    const game = createGame([entry]);
    game.storedItems[0] = { typeId: 'minecraft:stone', amount: 1, isStackableWith(other) { return other.typeId === this.typeId; } };
    game.inventory[0] = undefined;
    game.setTick(24000);
    if (used) game.failStorageClear(failure); else game.failItemMove(failure);
    game.send({ action, id: 1, note: '完成', ...(action === 'complete' ? { usedMaterials: completedUsage(game, 1) } : {}) }, action === 'complete' ? null : undefined);
    let current = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
    assert.equal(current.status, '工事中');
    assert.equal(action === 'complete' ? current.surrendered.disposal : current.cancellationRequest.itemRefund, undefined);
    assert.equal(game.storedItems[0].amount, 1);
    game.failStorageClear(false); game.failItemMove(false);
    game.send({ action, id: 1, note: '再試行', ...(action === 'complete' ? { usedMaterials: completedUsage(game, 1) } : {}) }, action === 'complete' ? null : undefined);
    if (action === 'refund_cancel_item') game.send({ action: 'finish_cancel', id: 1 });
    current = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
    assert.equal(current.status, action === 'complete' ? '完成' : '取消');
    assert.equal(game.storedItems[0], undefined);
    assert.equal(game.inventory.filter((item) => item?.typeId === 'minecraft:stone').length, used ? 0 : 1);
  }
});

test('返却先に品物が現れて移動が失敗した場合は再試行を許可しない', () => {
  const entry = { id: 1, kind: 'construction', requester: '旅人', status: '工事中', quote,
    payment: { materials: [], emeralds: 0, experience: 0 }, startedAt: 0,
    surrendered: { typeId: 'minecraft:stone', name: '', amount: 1, by: '旅人', storageSlot: 0 },
    cancellationRequest: { usageConfirmation: {}, itemConfirmation: { used: false }, materialRefund: { status: '返却済み' } } };
  const game = createGame([entry]);
  game.storedItems[0] = { typeId: 'minecraft:stone', amount: 1, isStackableWith(other) { return other.typeId === this.typeId; } };
  game.inventory[0] = undefined;
  game.failItemMove('partial');
  game.send({ action: 'refund_cancel_item', id: 1 });
  game.failItemMove(false);
  game.send({ action: 'refund_cancel_item', id: 1 });
  game.send({ action: 'finish_cancel', id: 1 });
  const current = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(current.status, '工事中');
  assert.equal(current.cancellationRequest.itemRefund.status, '返却処理中');
  assert.equal(game.inventory.filter((item) => item?.typeId === 'minecraft:stone').length, 1);
  assert.equal(game.storedItems[0].amount, 1);
});

test('スキル枠の検証は所有者と保有状態を確認する', () => {
  const validate = createGame().validateSkillSlot;
  const entry = { requester: '旅人', quote };
  const skill = { kind: 'skill', status: '完成', owner: '旅人', skillActive: true };
  assert.doesNotThrow(() => validate([skill, { ...skill, skillActive: false }], entry));
  assert.throws(() => validate([{ ...skill, skillActive: null }], entry), /保有状態を確認できません/);
  assert.throws(() => validate([skill, skill, skill], entry), /スキル枠が満杯/);
  assert.throws(() => validate([skill, skill, { id: 3, kind: 'skill', requester: '旅人', status: '工事中' }], entry), /スキル枠が満杯/);
  assert.throws(() => validate([], { ...entry, quote: { ...quote, ownership: '他人' } }), /依頼者本人/);
});

test('Muse は着手前の依頼を理由付きで拒否し保存・掲示できる', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'agree', id: 1 });
  const original = game.props.get('autocity:creation_ledger');
  game.send({ action: 'reject', id: 1, reason: '他人の家を壊す' });
  assert.equal(game.props.get('autocity:creation_ledger'), original);
  game.send({ action: 'reject', id: 1, reason: '' }, null);
  assert.equal(game.props.get('autocity:creation_ledger'), original);
  game.setSaveFailure(true);
  game.send({ action: 'reject', id: 1, reason: '他人の家を壊す' }, null);
  assert.equal(game.props.get('autocity:creation_ledger'), original);
  game.setSaveFailure(false);
  game.setSignMissing(true);
  game.send({ action: 'reject', id: 1, reason: '他人の家を壊す' }, null);
  let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '拒否');
  assert.equal(entry.rejection.reason, '他人の家を壊す');
  assert.equal(entry.rejection.by, 'Muse');
  assert.equal(entry.agreement, null);
  assert.equal(game.chest[0].amount, 5);
  game.setSignMissing(false);
  game.send({ action: 'publish', id: 1 });
  assert.ok(game.getSign().includes('拒否'));
  assert.ok(game.getSign().includes('他人の家を壊す'));
  game.send({ action: 'start', id: 1 });
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '拒否');
  assert.equal(game.chest[0].amount, 5);
  game.send({ ...request('通行'), description: '家を避けた橋' });
  const entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries.length, 2);
  assert.equal(entries[0].rejection.reason, '他人の家を壊す');
  assert.equal(entries[1].id, 2);
  assert.equal(entries[1].status, '受付');
  game.send({ action: 'quote', id: 2, quote }, null);
  game.send({ action: 'agree', id: 2 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[1].status, '合意');
});

test('共有物の維持担当は本人の申し出と引受人の操作を同じ台帳に記録する', () => {
  const completed = { id: 1, requester: '旅人', status: '完成', owner: '街', payment: { emeralds: 64 }, quote: { shared: true, maintenance: '燃料' } };
  const game = createGame([completed]);
  const otherMessages = [];
  const other = { typeId: 'minecraft:player', name: '他人', sendMessage: (m) => otherMessages.push(m) };
  game.send({ action: 'accept_maintenance', id: 1 }, other);
  assert.deepEqual(JSON.parse(game.props.get('autocity:creation_ledger'))[0], completed);
  game.send({ action: 'offer_maintenance', id: 1 }, other);
  assert.deepEqual(JSON.parse(game.props.get('autocity:creation_ledger'))[0], completed);
  game.send({ action: 'offer_maintenance', id: 1 });
  assert.ok(game.getSign().includes('maintenanceOffer'));
  game.send({ action: 'accept_maintenance', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].maintenanceOffer.by, '旅人');
  game.setSaveFailure(true);
  game.send({ action: 'accept_maintenance', id: 1 }, other);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].maintenanceOffer.by, '旅人');
  game.setSaveFailure(false);
  game.send({ action: 'accept_maintenance', id: 1 }, other);
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.maintenanceKeeper, '他人');
  assert.deepEqual(entry.maintenanceHandoffs.map(({ from, to }) => ({ from, to })), [{ from: '旅人', to: '他人' }]);
  assert.equal(entry.owner, '街');
  assert.deepEqual(entry.payment, { emeralds: 64 });
  assert.ok(game.getSign().includes('maintenanceHandoffs'));
  assert.ok(game.getSign().includes('他人'));
  game.send({ action: 'view', id: 1 });
  assert.ok(game.messages.at(-1).includes('maintenanceHandoffs'));
  game.send({ action: 'accept_maintenance', id: 1 }, other);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].maintenanceHandoffs.length, 1);
});

test('Muse が確認した担当者の事情に基づき別の本人が維持を引き継ぐ', () => {
  for (const reason of ['departure', 'unable_to_pay']) for (const recipient of ['player', 'resident']) {
    const completed = { id: 1, requester: '旅人', status: '完成', owner: '街', quote: { shared: true, maintenance: '燃料' } };
    const game = createGame([completed]);
    const next = recipient === 'player' ? { typeId: 'minecraft:player', name: '他人', sendMessage() {} } : game.addResident('カイト');
    const confirmation = { action: 'confirm_maintenance', id: 1, keeper: '旅人', reason, note: '現地で事情を確認' };
    game.send({ action: 'accept_maintenance', id: 1 }, next);
    game.send(confirmation, next);
    game.send(confirmation, null, { sourceBlock: {} });
    game.send({ ...confirmation, keeper: '別人' }, null);
    game.send({ ...confirmation, note: '  ' }, null);
    game.send({ ...confirmation, reason: 'unknown' }, null);
    assert.deepEqual(JSON.parse(game.props.get('autocity:creation_ledger'))[0], completed);
    game.send(confirmation, null);
    let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
    assert.equal(entry.maintenanceConfirmation.keeper, '旅人');
    assert.equal(entry.maintenanceConfirmation.note, '現地で事情を確認');
    game.send({ action: 'accept_maintenance', id: 1 });
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].maintenanceKeeper, undefined);
    game.send({ action: 'accept_maintenance', id: 1 }, next);
    entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
    assert.equal(entry.maintenanceKeeper, recipient === 'player' ? '他人' : 'カイト');
    assert.equal(entry.maintenanceHandoffs[0].from, '旅人');
    assert.equal(entry.maintenanceHandoffs[0].confirmation.reason, reason);
    assert.equal(entry.maintenanceHandoffs[0].confirmation.note, '現地で事情を確認');
    assert.equal(entry.maintenanceConfirmation, undefined);
    assert.equal(entry.owner, '街');
    assert.ok(game.getSign().includes('現地で事情を確認'));
    game.send({ action: 'view', id: 1 });
    assert.ok(game.messages.at(-1).includes('現地で事情を確認'));
  }
});

test('Muse の維持確認は対象外の依頼や保存失敗では記録されない', () => {
  for (const entry of [
    { id: 1, requester: '旅人', status: '工事中', quote: { shared: true, maintenance: '燃料' } },
    { id: 1, requester: '旅人', status: '完成', quote: { shared: false, maintenance: '燃料' } },
    { id: 1, requester: '旅人', status: '完成', quote: { shared: true, maintenance: '' } },
    { id: 1, requester: '旅人', status: '完成', quote: { shared: true, maintenance: '燃料' } },
  ]) {
    const game = createGame([entry], entry.status === '完成' && entry.quote.shared && !!entry.quote.maintenance);
    game.send({ action: 'confirm_maintenance', id: 1, keeper: '旅人', reason: 'departure', note: '確認' }, null);
    assert.deepEqual(JSON.parse(game.props.get('autocity:creation_ledger'))[0], entry);
  }
});

test('確認後に担当者が申し出た場合も確認を引継ぎ履歴に残す', () => {
  const game = createGame([{ id: 1, requester: '旅人', status: '完成', owner: '街', quote: { shared: true, maintenance: '燃料' } }]);
  const other = { typeId: 'minecraft:player', name: '他人', sendMessage() {} };
  game.send({ action: 'confirm_maintenance', id: 1, keeper: '旅人', reason: 'departure', note: '離脱を確認' }, null);
  game.send({ action: 'offer_maintenance', id: 1, reason: 'departure' });
  game.send({ action: 'accept_maintenance', id: 1 }, other);
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.maintenanceKeeper, '他人');
  assert.equal(entry.maintenanceHandoffs[0].confirmation.note, '離脱を確認');
  assert.equal(entry.maintenanceConfirmation, undefined);
});

test('完成前や私有の依頼は維持の引き継ぎを申し出られない', () => {
  for (const entry of [
    { id: 1, requester: '旅人', status: '工事中', quote: { shared: true, maintenance: '燃料' } },
    { id: 1, requester: '旅人', status: '完成', quote: { shared: false, maintenance: '燃料' } },
    { id: 1, requester: '旅人', status: '完成', quote: { shared: true, maintenance: '' } },
  ]) {
    const game = createGame([entry]);
    game.send({ action: 'offer_maintenance', id: 1 });
    assert.deepEqual(JSON.parse(game.props.get('autocity:creation_ledger'))[0], entry);
  }
});

test('維持担当者は離れる前に引継ぎを申し出て理由を記録する', () => {
  const completed = { id: 1, requester: '旅人', status: '完成', owner: '街', quote: { shared: true, maintenance: '燃料' } };
  const game = createGame([completed]);
  const other = { typeId: 'minecraft:player', name: '他人', sendMessage() {} };
  game.send({ action: 'offer_maintenance', id: 1, reason: 'departure' }, other);
  assert.deepEqual(JSON.parse(game.props.get('autocity:creation_ledger'))[0], completed);
  game.send({ action: 'offer_maintenance', id: 1, reason: 'invalid' });
  assert.deepEqual(JSON.parse(game.props.get('autocity:creation_ledger'))[0], completed);
  game.send({ action: 'offer_maintenance', id: 1, reason: 'unable_to_pay' });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].maintenanceOffer.reason, '支払い不可の申告');
  game.send({ action: 'offer_maintenance', id: 1, reason: 'departure' });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].maintenanceOffer.reason, '街を離れる申告');
  game.send({ action: 'accept_maintenance', id: 1 }, other);
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.maintenanceKeeper, '他人');
  assert.equal(entry.maintenanceHandoffs[0].reason, '街を離れる申告');
  assert.equal(entry.owner, '街');
  assert.ok(game.getSign().includes('街を離れる申告'));
});

test('住民本人は共有物の維持引継ぎを受け、台帳と掲示に記録される', () => {
  const completed = { id: 1, requester: '旅人', status: '完成', owner: '街', quote: { shared: true, maintenance: '燃料' } };
  const game = createGame([completed]);
  const resident = game.addResident('カイト');
  game.send({ action: 'accept_maintenance', id: 1 }, resident);
  assert.deepEqual(JSON.parse(game.props.get('autocity:creation_ledger'))[0], completed);
  game.send({ action: 'offer_maintenance', id: 1 });
  game.send({ action: 'accept_maintenance', id: 1 }, { typeId: 'autocity:resident', getDynamicProperty: () => JSON.stringify({ name: '偽の住民' }) });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].maintenanceKeeper, undefined);
  game.send({ action: 'accept_maintenance', id: 1 }, resident);
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.maintenanceKeeper, 'カイト');
  assert.deepEqual(entry.maintenanceHandoffs.map(({ from, to }) => ({ from, to })), [{ from: '旅人', to: 'カイト' }]);
  assert.equal(entry.maintenanceOffer, null);
  assert.ok(game.getSign().includes('カイト'));
  game.send({ action: 'view', id: 1 });
  assert.ok(game.messages.at(-1).includes('カイト'));
});

test('住民の維持担当者は申し出を記録し、別の本人に引き継げる', () => {
  const completed = { id: 1, requester: '旅人', status: '完成', owner: '街', quote: { shared: true, maintenance: '燃料' } };
  const game = createGame([completed]);
  const resident = game.addResident('カイト');
  const other = game.addResident('アオイ');
  game.send({ action: 'offer_maintenance', id: 1 });
  game.send({ action: 'accept_maintenance', id: 1 }, resident);
  const before = game.props.get('autocity:creation_ledger');
  game.send({ action: 'offer_maintenance', id: 1 }, other);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.send({ action: 'offer_maintenance', id: 1 }, { typeId: 'autocity:resident', getDynamicProperty: () => JSON.stringify({ name: 'カイト' }) });
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.setSaveFailure(true);
  game.send({ action: 'offer_maintenance', id: 1, reason: 'unable_to_pay' }, resident);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.setSaveFailure(false);
  game.send({ action: 'offer_maintenance', id: 1, reason: 'unable_to_pay' }, resident);
  let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.maintenanceOffer.by, 'カイト');
  assert.equal(entry.maintenanceOffer.reason, '支払い不可の申告');
  assert.ok(game.getSign().includes('カイト'));
  game.send({ action: 'accept_maintenance', id: 1 }, other);
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.maintenanceKeeper, 'アオイ');
  assert.deepEqual(entry.maintenanceHandoffs.map(({ from, to }) => ({ from, to })), [{ from: '旅人', to: 'カイト' }, { from: 'カイト', to: 'アオイ' }]);
  assert.equal(entry.maintenanceOffer, null);
  assert.equal(entry.owner, '街');
  assert.ok(game.getSign().includes('アオイ'));
  game.send({ action: 'view', id: 1 });
  assert.ok(game.messages.at(-1).includes('アオイ'));
});

test('着手前の取消は本人のみ可能で、納入箱に触れず再着手を拒否する', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'cancel', id: 1 }, { typeId: 'minecraft:player', name: '他人', sendMessage() {} });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
  game.send({ action: 'cancel', id: 1 });
  let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '取消');
  assert.equal(entry.agreement, null);
  assert.ok(game.getSign().includes('取消'));
  assert.equal(game.chest[0].amount, 5);
  game.send({ action: 'start', id: 1 });
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '取消');
  assert.equal(game.chest[0].amount, 5);
});

test('看板取得失敗後も取消を保存し、復旧後に取消を再掲する', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null);
  assert.ok(game.getSign().includes('minecraft:stone'));
  game.setSignMissing(true);
  game.send({ action: 'cancel', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '取消');
  assert.ok(game.messages.some((message) => message.includes('看板の更新に失敗')));
  assert.ok(game.getSign().includes('minecraft:stone'));
  game.setSignMissing(false);
  game.send({ action: 'publish', id: 1 });
  assert.ok(game.getSign().includes('取消'));
  assert.equal(game.chest[0].amount, 5);
});

test('取消の保存失敗は元の合意と箱を維持する', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'agree', id: 1 });
  game.setSaveFailure(true);
  game.send({ action: 'cancel', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
  assert.equal(game.chest[0].amount, 5);
});

test('着手後の取消要求は本人のみ保存でき、返却を確定せず作業報告を止める', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  game.send({ action: 'cancel', id: 1 }, { typeId: 'minecraft:player', name: '他人', sendMessage() {} });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].cancellationRequest, undefined);
  game.setSaveFailure(true);
  game.send({ action: 'cancel', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].cancellationRequest, undefined);
  game.setSaveFailure(false);
  game.send({ action: 'cancel', id: 1 });
  const before = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(before.status, '工事中');
  assert.equal(before.cancellationRequest.by, '旅人');
  assert.equal(game.chest[0].amount, 1);
  game.setTick(24000);
  game.send({ action: 'progress', id: 1, note: '作業' }, null);
  game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
  assert.deepEqual(JSON.parse(game.props.get('autocity:creation_ledger'))[0], before);
  assert.equal(game.chest[0].amount, 1);
});

test('取消時の未使用材料を本人に返却し、再実行で重複しない', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  game.send({ action: 'cancel', id: 1 });
  game.send({ action: 'refund_cancel_materials', id: 1 });
  assert.equal(game.inventory[1], undefined);
  game.send({ action: 'confirm_cancel_usage', id: 1, note: '取消時点', usedMaterials: [{ typeId: 'minecraft:stone', amount: 3 }] }, null);
  game.send({ action: 'refund_cancel_materials', id: 1 }, { typeId: 'minecraft:player', name: '他人', sendMessage() {} });
  assert.equal(game.inventory[1], undefined);
  game.setSaveFailure(true);
  game.send({ action: 'refund_cancel_materials', id: 1 });
  assert.equal(game.inventory[1], undefined);
  game.setSaveFailure(false);
  game.send({ action: 'refund_cancel_materials', id: 1 });
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(game.inventory[1].typeId, 'minecraft:stone');
  assert.equal(game.inventory[1].amount, 1);
  assert.deepEqual(entry.cancellationRequest.materialRefund.materials, [{ typeId: 'minecraft:stone', amount: 1 }]);
  assert.equal(entry.cancellationRequest.materialRefund.status, '返却済み');
  assert.equal(entry.status, '工事中');
  game.send({ action: 'refund_cancel_materials', id: 1 });
  assert.equal(game.inventory[2], undefined);
  assert.deepEqual(JSON.parse(game.props.get('autocity:creation_ledger'))[0], entry);
});

test('材料のみの依頼は取消時の返却後に本人が取消を完了できる', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  game.send({ action: 'cancel', id: 1 });
  game.send({ action: 'finish_cancel', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '工事中');
  game.send({ action: 'confirm_cancel_usage', id: 1, note: '取消時点', usedMaterials: [{ typeId: 'minecraft:stone', amount: 3 }] }, null);
  const confirmed = game.props.get('autocity:creation_ledger');
  game.send({ action: 'finish_cancel', id: 1 });
  assert.equal(game.props.get('autocity:creation_ledger'), confirmed);
  game.send({ action: 'refund_cancel_materials', id: 1 });
  const before = game.props.get('autocity:creation_ledger');
  game.send({ action: 'finish_cancel', id: 1 }, { typeId: 'minecraft:player', name: '他人', sendMessage() {} });
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.setSaveFailure(true);
  game.send({ action: 'finish_cancel', id: 1 });
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.setSaveFailure(false);
  game.send({ action: 'finish_cancel', id: 1 });
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '取消');
  assert.equal(entry.cancellationRequest.usageConfirmation.usedMaterials[0].amount, 3);
  assert.equal(entry.cancellationRequest.materialRefund.materials[0].amount, 1);
  assert.equal(game.inventory[1].amount, 1);
  game.send({ action: 'view', id: 1 });
  assert.ok(game.messages.at(-1).includes('取消'));
  game.send({ action: 'finish_cancel', id: 1 });
  assert.deepEqual(JSON.parse(game.props.get('autocity:creation_ledger'))[0], entry);
});

test('材料以外の対価を支払った依頼は材料返却だけで取消完了しない', () => {
  const game = createGame();
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote: { ...quote, emeralds: 1 } }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  game.send({ action: 'cancel', id: 1 });
  game.send({ action: 'confirm_cancel_usage', id: 1, note: '取消時点', usedMaterials: [{ typeId: 'minecraft:stone', amount: 3 }] }, null);
  game.send({ action: 'refund_cancel_materials', id: 1 });
  const before = game.props.get('autocity:creation_ledger');
  game.send({ action: 'finish_cancel', id: 1 });
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  assert.equal(JSON.parse(before)[0].status, '工事中');
});

test('Muse は取消時の材料以外の使用量を納入額と照合して記録する', () => {
  const game = createGame();
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 3, clone() { return { ...this }; } };
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote: { ...quote, emeralds: 3 } }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  game.send({ action: 'cancel', id: 1 });
  const before = game.props.get('autocity:creation_ledger');
  const confirmation = (usedPayment) => ({ action: 'confirm_cancel_usage', id: 1, note: '取消時点', usedMaterials: [{ typeId: 'minecraft:stone', amount: 3 }], usedPayment });
  game.send(confirmation({ emeralds: 1, experience: 0 }));
  game.send(confirmation({ emeralds: 4, experience: 0 }), null);
  game.send(confirmation({ emeralds: 1, experience: -1 }), null);
  game.send(confirmation({ emeralds: 1 }), null);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.setSaveFailure(true);
  game.send(confirmation({ emeralds: 1, experience: 0 }), null);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.setSaveFailure(false);
  game.send(confirmation({ emeralds: 1, experience: 0 }), null);
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.deepEqual(entry.cancellationRequest.usageConfirmation.usedPayment, { emeralds: 1, experience: 0 });
  assert.equal(entry.cancellationRequest.materialRefund, undefined);
  assert.equal(entry.status, '工事中');
  game.send({ action: 'finish_cancel', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '工事中');
});

test('材料確認後に省略した対価使用量を追加確認して取消を完了する', () => {
  const game = createGame();
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 3, clone() { return { ...this }; } };
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote: { ...quote, scale: 2, axes: [{ name: '範囲', scale: 2 }], emeralds: 3, experience: 5, days: 1 } }, null);
  game.send({ action: 'agree', id: 1 }); game.send({ action: 'start', id: 1 }); game.send({ action: 'cancel', id: 1 });
  game.send({ action: 'confirm_cancel_usage', id: 1, note: '材料確認', usedMaterials: [{ typeId: 'minecraft:stone', amount: 3 }] }, null);
  game.send({ action: 'refund_cancel_materials', id: 1 });
  const before = game.props.get('autocity:creation_ledger');
  const confirm = (usedPayment) => ({ action: 'confirm_cancel_usage', id: 1, usedPayment });
  game.send(confirm({ emeralds: 1, experience: 2 }));
  game.send(confirm({ emeralds: 4, experience: 2 }), null);
  game.send({ ...confirm({ emeralds: 1, experience: 2 }), usedMaterials: [{ typeId: 'minecraft:stone', amount: 0 }] }, null);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.setSaveFailure(true);
  game.send(confirm({ emeralds: 1, experience: 2 }), null);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.setSaveFailure(false);
  game.send(confirm({ emeralds: 1, experience: 2 }), null);
  let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  const previous = JSON.parse(before)[0].cancellationRequest;
  assert.deepEqual(entry.cancellationRequest.usageConfirmation.usedMaterials, previous.usageConfirmation.usedMaterials);
  assert.deepEqual(entry.cancellationRequest.materialRefund, previous.materialRefund);
  const confirmed = game.props.get('autocity:creation_ledger');
  game.send(confirm({ emeralds: 0, experience: 0 }), null);
  assert.equal(game.props.get('autocity:creation_ledger'), confirmed);
  game.send({ action: 'refund_cancel_payment', id: 1 });
  assert.equal(game.inventory[2].amount, 2);
  assert.equal(game.getXp(), 48);
  game.send({ action: 'refund_cancel_payment', id: 1 });
  assert.equal(game.getXp(), 48);
  game.send({ action: 'finish_cancel', id: 1 });
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '取消');
  game.send({ action: 'view', id: 1 });
  assert.ok(game.messages.at(-1).includes('取消'));
});

test('使用確認済みのエメラルドと経験値を返却し取消を完了する', () => {
  const game = createGame();
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 3, clone() { return { ...this }; } };
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote: { ...quote, scale: 2, axes: [{ name: '範囲', scale: 2 }], emeralds: 3, experience: 5, days: 1 } }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  assert.equal(game.getXp(), 45);
  game.send({ action: 'cancel', id: 1 });
  game.send({ action: 'refund_cancel_payment', id: 1 });
  assert.equal(game.getXp(), 45);
  game.send({ action: 'confirm_cancel_usage', id: 1, note: '取消時点', usedMaterials: [{ typeId: 'minecraft:stone', amount: 3 }], usedPayment: { emeralds: 1, experience: 2 } }, null);
  game.send({ action: 'refund_cancel_materials', id: 1 });
  game.send({ action: 'refund_cancel_payment', id: 1 }, { typeId: 'minecraft:player', name: '他人', sendMessage() {} });
  assert.equal(game.getXp(), 45);
  game.send({ action: 'refund_cancel_payment', id: 1 });
  assert.equal(game.inventory[2].typeId, 'minecraft:emerald');
  assert.equal(game.inventory[2].amount, 2);
  assert.equal(game.getXp(), 48);
  let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.cancellationRequest.paymentRefund.status, '返却済み');
  assert.equal(entry.cancellationRequest.paymentRefund.experience, 3);
  game.send({ action: 'refund_cancel_payment', id: 1 });
  assert.equal(game.getXp(), 48);
  assert.equal(game.inventory[3], undefined);
  game.send({ action: 'finish_cancel', id: 1 });
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '取消');
  game.send({ action: 'view', id: 1 });
  assert.ok(game.messages.at(-1).includes('取消'));
});

test('対価返却で持ち物の書き込みに失敗した場合は再試行できる', () => {
  const game = createGame();
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 3, clone() { return { ...this }; } };
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote: { ...quote, scale: 2, axes: [{ name: '範囲', scale: 2 }], emeralds: 3, experience: 5, days: 1 } }, null);
  game.send({ action: 'agree', id: 1 }); game.send({ action: 'start', id: 1 }); game.send({ action: 'cancel', id: 1 });
  game.send({ action: 'confirm_cancel_usage', id: 1, note: '取消時点', usedMaterials: [{ typeId: 'minecraft:stone', amount: 3 }], usedPayment: { emeralds: 1, experience: 2 } }, null);
  game.failInventory(1);
  game.send({ action: 'refund_cancel_payment', id: 1 });
  assert.equal(game.getXp(), 45);
  assert.equal(game.inventory[1], undefined);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].cancellationRequest.paymentRefund, undefined);
  game.failInventory(-1);
  game.send({ action: 'refund_cancel_payment', id: 1 });
  assert.equal(game.getXp(), 48);
  assert.equal(game.inventory[1].amount, 2);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].cancellationRequest.paymentRefund.status, '返却済み');
});

test('材料返却中の書き込み失敗後は返却を取り消して再試行できる', () => {
  const game = createGame();
  game.chest[1] = { typeId: 'minecraft:dirt', amount: 1, clone() { return { ...this }; } };
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote: { ...quote, materials: [...quote.materials, { typeId: 'minecraft:dirt', amount: 1 }] } }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  game.send({ action: 'cancel', id: 1 });
  game.send({ action: 'confirm_cancel_usage', id: 1, note: '取消時点', usedMaterials: [{ typeId: 'minecraft:stone', amount: 3 }, { typeId: 'minecraft:dirt', amount: 0 }] }, null);
  game.failInventory(2);
  game.send({ action: 'refund_cancel_materials', id: 1 });
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.cancellationRequest.materialRefund, undefined);
  assert.equal(game.inventory[1], undefined);
  assert.equal(game.inventory[2], undefined);
  game.failInventory(-1);
  game.send({ action: 'refund_cancel_materials', id: 1 });
  assert.equal(game.inventory[1].amount, 1);
  assert.equal(game.inventory[2].typeId, 'minecraft:dirt');
  assert.equal(game.inventory[2].amount, 1);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].cancellationRequest.materialRefund.status, '返却済み');
  game.send({ action: 'refund_cancel_materials', id: 1 });
  assert.equal(game.inventory[3], undefined);
});

test('材料返却後の台帳保存に失敗した場合も返却を取り消して再試行できる', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  game.send({ action: 'cancel', id: 1 });
  game.send({ action: 'confirm_cancel_usage', id: 1, note: '取消時点', usedMaterials: [{ typeId: 'minecraft:stone', amount: 3 }] }, null);
  game.setSaveFailure('refund_complete');
  game.send({ action: 'refund_cancel_materials', id: 1 });
  assert.equal(game.inventory[1], undefined);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].cancellationRequest.materialRefund, undefined);
  game.setSaveFailure(false);
  game.send({ action: 'refund_cancel_materials', id: 1 });
  assert.equal(game.inventory[1].amount, 1);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].cancellationRequest.materialRefund.status, '返却済み');
});

test('材料返却の取り消しも失敗した場合は処理中を保持し再実行しない', () => {
  const game = createGame();
  game.chest[1] = { typeId: 'minecraft:dirt', amount: 1, clone() { return { ...this }; } };
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote: { ...quote, materials: [...quote.materials, { typeId: 'minecraft:dirt', amount: 1 }] } }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  game.send({ action: 'cancel', id: 1 });
  game.send({ action: 'confirm_cancel_usage', id: 1, note: '取消時点', usedMaterials: [{ typeId: 'minecraft:stone', amount: 3 }, { typeId: 'minecraft:dirt', amount: 0 }] }, null);
  game.failInventory(2);
  game.failInventoryClear(true);
  game.send({ action: 'refund_cancel_materials', id: 1 });
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.cancellationRequest.materialRefund.status, '返却処理中');
  assert.equal(game.inventory[1].amount, 1);
  game.failInventory(-1);
  game.failInventoryClear(false);
  game.send({ action: 'refund_cancel_materials', id: 1 });
  assert.equal(game.inventory[1].amount, 1);
  assert.equal(game.inventory[2], undefined);
  assert.deepEqual(JSON.parse(game.props.get('autocity:creation_ledger'))[0], entry);
});

test('Muse は取消要求後の使用量を納入量と累計に照合して記録する', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  game.send({ action: 'progress', id: 1, note: '途中', usedMaterials: [{ typeId: 'minecraft:stone', amount: 2 }] }, null);
  game.send({ action: 'cancel', id: 1 });
  const getEntry = () => JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  const before = getEntry();
  const confirmation = (amount) => ({ action: 'confirm_cancel_usage', id: 1, note: '取消時点', usedMaterials: [{ typeId: 'minecraft:stone', amount }] });
  game.send(confirmation(3));
  game.send(confirmation(1), null);
  game.send(confirmation(5), null);
  game.send({ action: 'confirm_cancel_usage', id: 1, note: '取消時点' }, null);
  assert.deepEqual(getEntry(), before);
  game.setSaveFailure(true);
  game.send(confirmation(3), null);
  assert.deepEqual(getEntry(), before);
  game.setSaveFailure(false);
  game.send(confirmation(3), null);
  const after = getEntry();
  assert.deepEqual(after.cancellationRequest.usageConfirmation.usedMaterials, [{ typeId: 'minecraft:stone', amount: 3 }]);
  assert.equal(after.cancellationRequest.usageConfirmation.by, 'Muse');
  assert.equal(after.status, '工事中');
  assert.equal(game.chest[0].amount, 1);
  game.send(confirmation(4), null);
  game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
  assert.deepEqual(getEntry(), after);
});

for (const kind of ['construction', 'skill']) test(`${kind} は合意・納入・時間を経て Muse の完成報告を記録する`, () => {
  const game = createGame();
  game.send({ ...request('通行'), kind });
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'start', id: 1 });
  assert.equal(game.chest[0].amount, 5);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  assert.equal(game.chest[0].amount, 1);
  let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '工事中');
  assert.equal(entry.payment.materials[0].amount, 4);
  game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '工事中');
  game.send({ action: 'progress', id: 1, note: '途中' }, null);
  game.setTick(12000);
  game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '完成');
  assert.equal(entry.owner, '旅人');
  assert.deepEqual(entry.progress.map((x) => x.note), ['途中', '完成']);
  assert.equal(entry.requester, '旅人');
  assert.equal(entry.kind, kind);
  assert.equal(entry.completedAt, 12000);
  assert.equal(entry.payment.materials[0].amount, 4);
  assert.ok(game.getSign().includes('完成'));
  assert.ok(game.getSign().includes('minecraft:stone'));
  game.send({ action: 'view', id: 1 });
  const displayed = game.messages.at(-1);
  assert.ok(displayed.includes('完成'));
  assert.ok(displayed.includes('旅人'));
  assert.ok(displayed.includes('minecraft:stone'));
});

test('Muse の材料使用報告は納入済み数量の範囲で累積し、台帳で閲覧できる', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  const usage = (amount) => ({ action: 'progress', id: 1, note: '作業報告', usedMaterials: [{ typeId: 'minecraft:stone', amount }] });
  let before = game.props.get('autocity:creation_ledger');
  game.send(usage(1));
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.send(usage(5), null);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.send({ ...usage(1), usedMaterials: [{ typeId: 'minecraft:dirt', amount: 1 }] }, null);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.send({ ...usage(1), usedMaterials: [{ typeId: 'minecraft:stone', amount: 1 }, { typeId: 'minecraft:stone', amount: 1 }] }, null);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.setSaveFailure(true);
  game.send(usage(2), null);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.setSaveFailure(false);
  game.send(usage(2), null);
  let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.deepEqual(entry.progress[0].usedMaterials, [{ typeId: 'minecraft:stone', amount: 2 }]);
  before = game.props.get('autocity:creation_ledger');
  game.send(usage(1), null);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.send(usage(4), null);
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.progress[1].usedMaterials[0].amount, 4);
  assert.equal(entry.payment.materials[0].amount, 4);
  assert.equal(game.chest[0].amount, 1);
  game.send({ action: 'view', id: 1 });
  assert.ok(game.messages.at(-1).includes('usedMaterials'));
});

test('完成記録は看板更新失敗後も保存され復旧後に再掲できる', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  game.setTick(12000);
  game.setSignFailure(true);
  game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
  const completed = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(completed.status, '完成');
  assert.equal(completed.payment.materials[0].amount, 4);
  assert.ok(game.messages.some((message) => message.includes('看板の更新に失敗')));
  game.setSignFailure(false);
  game.send({ action: 'publish', id: 1 });
  assert.ok(game.getSign().includes('完成'));
  assert.ok(game.getSign().includes('minecraft:stone'));
  assert.deepEqual(JSON.parse(game.props.get('autocity:creation_ledger'))[0], completed);
});

test('不足した材料や必要な同意が未確認なら着手せず消費しない', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote: { ...quote, materials: [{ typeId: 'minecraft:stone', amount: 6 }] } }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  assert.equal(game.chest[0].amount, 5);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
  const large = { ...quote, scale: 4, axes: [{ name: '街', scale: 4 }], emeralds: 200, experience: 5, days: 7, maintenance: '燃料', residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: large }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  assert.equal(game.chest[0].amount, 5);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
});

test('材料消費が箱に反映されなければ着手せず、復元後に再試行できる', () => {
  for (const amount of [4, 5]) {
    const game = createGame();
    game.chest[1] = { typeId: 'minecraft:emerald', amount: 5, clone() { return { ...this }; } };
    game.send(request('通行'));
    game.send({ action: 'quote', id: 1, quote: { ...quote, scale: 2, axes: [{ name: '規模', scale: 2 }], materials: [{ typeId: 'minecraft:stone', amount }], emeralds: 3, experience: 7, days: 1 } }, null);
    game.send({ action: 'agree', id: 1 });
    game.ignoreConsumption(0);
    game.send({ action: 'start', id: 1 });
    const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
    assert.equal(entry.status, '合意');
    assert.equal(entry.payment, undefined);
    assert.equal(game.chest[0].amount, 5);
    assert.equal(game.getXp(), 50);
    assert.ok(!game.messages.some((message) => message.includes('納入を確認し着手')));
    game.ignoreConsumption(-1);
    game.send({ action: 'start', id: 1 });
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '工事中');
    assert.equal(game.chest[0]?.amount ?? 0, 5 - amount);
    assert.equal(game.getXp(), 43);
  }
});

test('着手の台帳保存に失敗したら箱の材料を戻す', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'agree', id: 1 });
  game.setSaveFailure(true);
  game.send({ action: 'start', id: 1 });
  assert.equal(game.chest[0].amount, 5);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
  assert.ok(game.messages.at(-1).includes('失敗'));
});

test('着手の保存失敗後に材料の復元も失敗した場合は未復元を通知する', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'agree', id: 1 });
  game.failRestore(0);
  game.setSaveFailure('start');
  game.send({ action: 'start', id: 1 });
  assert.equal(game.chest[0].amount, 1);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '納入処理中');
  assert.ok(game.messages.at(-1).includes('返却を確認できません'));
  game.chest[0].amount = 5;
  game.setSaveFailure(false);
  game.send({ action: 'start', id: 1 });
  assert.equal(game.chest[0].amount, 5);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '納入処理中');
});

test('消費後の保存失敗から返却できた場合は合意に戻して再着手できる', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'agree', id: 1 });
  game.setSaveFailure('start');
  game.send({ action: 'start', id: 1 });
  assert.equal(game.chest[0].amount, 5);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
  game.setSaveFailure(false);
  game.send({ action: 'start', id: 1 });
  assert.equal(game.chest[0].amount, 1);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '工事中');
});

test('書き戻しが反映されなければ返却済みにせず再消費を防ぐ', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'agree', id: 1 });
  game.ignoreRestore(0);
  game.setSaveFailure('start');
  game.send({ action: 'start', id: 1 });
  assert.equal(game.chest[0].amount, 1);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '納入処理中');
  assert.ok(game.messages.at(-1).includes('返却を確認できません'));
  game.setSaveFailure(false);
  game.send({ action: 'start', id: 1 });
  assert.equal(game.chest[0].amount, 1);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '納入処理中');
});

test('材料、エメラルド、経験値を確認して消費し、保存失敗時は戻す', () => {
  const game = createGame();
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 5, clone() { return { ...this }; } };
  const second = { ...quote, scale: 2, axes: [{ name: '規模', scale: 2 }], emeralds: 3, experience: 7, days: 1 };
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote: second }, null);
  game.send({ action: 'agree', id: 1 });
  game.setSaveFailure(true);
  game.send({ action: 'start', id: 1 });
  assert.equal(game.chest[0].amount, 5);
  assert.equal(game.chest[1].amount, 5);
  assert.equal(game.getXp(), 50);
  game.setSaveFailure(false);
  game.send({ action: 'start', id: 1 });
  assert.equal(game.chest[0].amount, 1);
  assert.equal(game.chest[1].amount, 2);
  assert.equal(game.getXp(), 43);
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.payment.emeralds, 3);
  assert.equal(entry.payment.experience, 7);
});

test('経験値不足と納入箱の書き込み失敗は着手せず対価を残す', () => {
  const game = createGame();
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 5, clone() { return { ...this }; } };
  const second = { ...quote, scale: 2, axes: [{ name: '規模', scale: 2 }], emeralds: 3, experience: 7, days: 1 };
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote: second }, null);
  game.send({ action: 'agree', id: 1 });
  game.setXp(6);
  game.send({ action: 'start', id: 1 });
  assert.equal(game.chest[0].amount, 5);
  assert.equal(game.getXp(), 6);
  game.setXp(50);
  game.failChest(1);
  game.send({ action: 'start', id: 1 });
  assert.equal(game.chest[0].amount, 5);
  assert.equal(game.chest[1].amount, 5);
  assert.equal(game.getXp(), 50);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
});

test('Museの見積もり後は本人のみ合意でき、再見積もりで旧合意が失効する', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '見積もり');
  assert.ok(game.messages.some((message) => message.includes('minecraft:stone')));
  assert.ok(game.getSign().includes('minecraft:stone'));
  game.send({ action: 'agree', id: 1 }, { typeId: 'minecraft:player', name: '他人', sendMessage() {} });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '見積もり');
  game.send({ action: 'agree', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].agreement.by, '旅人');
  game.send({ action: 'quote', id: 1, quote: { ...quote, days: 1 } }, null);
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '見積もり');
  assert.equal(entry.agreement, null);
  assert.equal(entry.quote.days, 1);
  assert.ok(game.getSign().includes('\"days\":1'));
});

test('見積もりは最大の軸と必須の対価を検証する', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote: { ...quote, axes: [{ name: '範囲', scale: 3 }] } }, null);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '受付');
  game.send({ action: 'quote', id: 1, quote: { ...quote, scale: 2, axes: [{ name: '範囲', scale: 2 }], days: 1 } }, null);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '受付');
});

test('各規模と共有地の見積もりで指定された必須条件を確認する', () => {
  const cases = [
    { scale: 1, changes: {}, invalid: { experience: 1 } },
    { scale: 2, changes: { emeralds: 20, experience: 1, days: 1 }, invalid: { experience: 0 } },
    { scale: 3, changes: { emeralds: 64, experience: 1, days: 3 }, invalid: { surrender: true } },
    { scale: 4, changes: { emeralds: 200, experience: 5, days: 7, maintenance: '燃料', residents: ['カイト'] }, invalid: { residents: [] } },
    { scale: 5, changes: { emeralds: 200, experience: 5, days: 90, maintenance: '燃料', residents: ['カイト'], surrender: true }, invalid: { surrender: false } },
  ];
  for (const { scale, changes, invalid } of cases) {
    const game = createGame();
    const candidate = { ...quote, ...changes, scale, axes: [{ name: '範囲', scale }] };
    game.send(request(`規模${scale}`));
    const before = game.props.get('autocity:creation_ledger');
    game.send({ action: 'quote', id: 1, quote: { ...candidate, materials: [] } }, null);
    assert.equal(game.props.get('autocity:creation_ledger'), before);
    assert.equal(game.getSign(), '');
    game.send({ action: 'quote', id: 1, quote: { ...candidate, ...invalid } }, null);
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '受付');
    game.send({ action: 'quote', id: 1, quote: candidate }, null);
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].quote.scale, scale);
  }
  const game = createGame();
  const shared = { ...quote, scale: 3, axes: [{ name: '範囲', scale: 3 }], emeralds: 64, experience: 1, days: 3, shared: true, ownership: '街', occupation: '広場を3日', residents: ['カイト'] };
  game.send(request('共有地'));
  for (const invalid of [{ residents: [] }, { occupation: '' }]) {
    game.send({ action: 'quote', id: 1, quote: { ...shared, ...invalid } }, null);
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '受付');
  }
  game.send({ action: 'quote', id: 1, quote: shared }, null);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].quote.occupation, '広場を3日');
});

test('私有地の見積もりは依頼者本人の所有に限り、完成時も本人を記録する', () => {
  const game = createGame();
  game.send(request('私有地の橋'));
  game.send({ action: 'quote', id: 1, quote: { ...quote, ownership: '他人' } }, null);
  game.send({ action: 'agree', id: 1 });
  let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '受付');
  assert.equal(entry.quote, undefined);
  assert.equal(game.getSign(), '');
  game.send({ action: 'quote', id: 1, quote }, null);
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.quote.ownership, '旅人');
  assert.ok(game.getSign().includes('旅人'));
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  game.setTick(12000);
  game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '完成');
  assert.equal(entry.owner, '旅人');
  assert.ok(game.getSign().includes('旅人'));
});

test('保存済みの私有地の工事も完成時は依頼者を所有者に記録する', () => {
  const entry = { id: 1, kind: 'construction', requester: '旅人', status: '工事中', startedAt: 0, payment: { materials: [] }, quote: { shared: false, ownership: '他人', maintenance: '', days: 0.5 } };
  const game = createGame([entry]);
  game.setTick(12000);
  game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: [] }, null);
  const completed = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(completed.status, '完成');
  assert.equal(completed.owner, '旅人');
});

test('共有地の所有者は街とし、個人所有の見積もりを拒否する', () => {
  const game = createGame();
  const sharedQuote = { ...quote, shared: true, occupation: '広場の一角を1日', ownership: '街' };
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote: { ...sharedQuote, ownership: '旅人' } }, null);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '受付');
  game.send({ action: 'quote', id: 1, quote: sharedQuote }, null);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].quote.ownership, '街');
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  game.setTick(12000);
  game.send({ action: 'complete', id: 1, note: '橋が完成', usedMaterials: completedUsage(game, 1) }, null);
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '完成');
  assert.equal(entry.owner, '街');
  assert.equal(entry.requester, '旅人');
});

test('保存済みの共有地の工事を完成したときも所有者は街になる', () => {
  const entry = { id: 1, requester: '旅人', status: '工事中', startedAt: 0, payment: { materials: [] }, quote: { shared: true, ownership: '旅人', maintenance: '', days: 0.5 } };
  const game = createGame([entry]);
  game.setTick(12000);
  game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
  const completed = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(completed.status, '完成');
  assert.equal(completed.owner, '街');
  assert.equal(completed.requester, '旅人');
});

test('コマンドブロックから見積もりを保存しない', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null, { sourceBlock: {} });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '受付');
});

test('看板の書き込み失敗を通知し、保存された見積もりを再掲できる', () => {
  const game = createGame();
  game.send(request('通行'));
  game.setSignFailure(true);
  game.send({ action: 'quote', id: 1, quote }, null);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '見積もり');
  assert.ok(game.messages.some((message) => message.includes('看板の更新に失敗')));
  assert.equal(game.getSign(), '');
  game.setSignFailure(false);
  game.send({ action: 'publish', id: 1 });
  assert.ok(game.getSign().includes('minecraft:stone'));
  assert.ok(game.messages.at(-1).includes('看板に掲示しました'));
});

test('見積もり時の看板取得失敗を通知し、復旧後に再掲できる', () => {
  const game = createGame();
  game.send(request('通行'));
  game.setSignMissing(true);
  game.send({ action: 'quote', id: 1, quote }, null);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '見積もり');
  assert.ok(game.messages.some((message) => message.includes('看板の更新に失敗')));
  assert.equal(game.getSign(), '');
  game.setSignMissing(false);
  game.send({ action: 'publish', id: 1 });
  assert.ok(game.getSign().includes('minecraft:stone'));
});

test('依頼追加時の看板失敗を通知し再見積もり待ちの台帳を保持する', () => {
  const game = createGame();
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'agree', id: 1 });
  game.setSignFailure(true);
  game.send({ ...request('通行'), description: '橋の延長' });
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '受付');
  assert.equal(entry.agreement, null);
  assert.equal(entry.quote, null);
  assert.equal(entry.parts.length, 2);
  assert.ok(game.messages.some((message) => message.includes('看板の更新に失敗')));
  game.setSignFailure(false);
  game.send({ action: 'publish', id: 1 });
  assert.ok(game.messages.at(-1).includes('掲示できる見積もりがありません'));
});

test('手放す候補は本人の持ち物から選び、再見積もりで選択を失効する', () => {
  const game = createGame();
  const largeQuote = { ...quote, scale: 4, axes: [{ name: '範囲', scale: 4 }], emeralds: 200, experience: 5, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote: largeQuote }, null);
  game.send({ action: 'candidates', id: 1 });
  assert.ok(game.messages.at(-1).includes('minecraft:iron_pickaxe'));
  game.send({ action: 'select_surrender', id: 1, slot: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].surrenderSelection, null);
  game.send({ action: 'select_surrender', id: 1, slot: 0 }, { typeId: 'minecraft:player', name: '他人', sendMessage() {} });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].surrenderSelection, null);
  game.send({ action: 'select_surrender', id: 1, slot: 0 });
  let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.surrenderSelection.typeId, 'minecraft:iron_pickaxe');
  assert.equal(entry.surrenderSelection.by, '旅人');
  assert.ok(game.messages.at(-1).includes('消費はまだ'));
  game.send({ action: 'quote', id: 1, quote: largeQuote }, null);
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.surrenderSelection, null);
});

test('本人が記録した品は所持中だけ記録内容と共に候補に現れ、選択だけでは消費されない', () => {
  const game = createGame();
  const largeQuote = { ...quote, scale: 4, axes: [{ name: '範囲', scale: 4 }], emeralds: 200, experience: 5, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'remember_item', slot: 0, note: '' });
  assert.equal(game.props.has('autocity:players'), false);
  game.send({ action: 'remember_item', slot: 1, note: '旅の道具' });
  assert.equal(game.props.has('autocity:players'), false);
  game.setSaveFailure(true);
  game.send({ action: 'remember_item', slot: 0, note: '旅の道具' });
  assert.equal(game.props.has('autocity:players'), false);
  game.setSaveFailure(false);
  game.props.set('autocity:players', JSON.stringify({ '旅人': { seal: { water: true }, mark: {}, s1Day: 4 }, '他人': { keepsakes: [{ typeId: 'minecraft:stone', name: '', note: '他人の記録' }] } }));
  game.send({ action: 'remember_item', slot: 0, note: '旅の道具' });
  const players = JSON.parse(game.props.get('autocity:players'));
  const record = players['旅人'].keepsakes;
  assert.deepEqual(record, [{ typeId: 'minecraft:iron_pickaxe', name: '古い道具', note: '旅の道具' }]);
  assert.deepEqual(players['旅人'].seal, { water: true });
  assert.equal(players['旅人'].s1Day, 4);
  assert.equal(players['他人'].keepsakes[0].note, '他人の記録');
  assert.equal(game.inventory[0].amount, 1);
  game.send(request('通行'));
  game.send({ action: 'quote', id: 1, quote: largeQuote }, null);
  game.send({ action: 'candidates', id: 1 });
  assert.ok(game.messages.at(-1).includes('旅の道具'));
  assert.ok(!game.messages.at(-1).includes('他人の記録'));
  game.send({ action: 'select_surrender', id: 1, slot: 0 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].surrenderSelection.by, '旅人');
  assert.equal(game.inventory[0].amount, 1);
  game.inventory[0] = { typeId: 'minecraft:stone', amount: 1 };
  game.send({ action: 'candidates', id: 1 });
  assert.ok(!game.messages.at(-1).includes('旅の道具'));
});

test('本人の完成済みスキルだけを候補にして選び、再見積もりで選択を失効する', () => {
  const own = { id: 1, kind: 'skill', status: '完成', requester: '旅人', owner: '旅人', skillActive: true, description: '水の合図' };
  const other = { id: 2, kind: 'skill', status: '完成', requester: '他人', owner: '他人', skillActive: true, description: '他人の技能' };
  const unfinished = { id: 3, kind: 'skill', status: '工事中', requester: '旅人', owner: '旅人', description: '未完成の技能' };
  const game = createGame([own, other, unfinished]);
  const largeQuote = { ...quote, scale: 4, axes: [{ name: '範囲', scale: 4 }], emeralds: 200, experience: 5, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send(request('通行'));
  game.send({ action: 'quote', id: 4, quote: largeQuote }, null);
  game.send({ action: 'candidates', id: 4 });
  const message = game.messages.at(-1);
  assert.ok(message.includes('水の合図'));
  assert.ok(!message.includes('他人の技能'));
  assert.ok(!message.includes('未完成の技能'));
  game.send({ action: 'select_surrender', id: 4, skillId: 2 });
  let entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[3].surrenderSelection, null);
  game.send({ action: 'select_surrender', id: 4, skillId: 3 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[3].surrenderSelection, null);
  game.send({ action: 'select_surrender', id: 4, skillId: 1 }, { typeId: 'minecraft:player', name: '他人', sendMessage() {} });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[3].surrenderSelection, null);
  game.send({ action: 'select_surrender', id: 4, skillId: 1 });
  entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[3].surrenderSelection.skillId, 1);
  assert.equal(entries[3].surrenderSelection.by, '旅人');
  assert.deepEqual(entries[0], own);
  assert.ok(game.messages.at(-1).includes('消費はまだ'));
  game.send({ action: 'agree', id: 4 });
  game.send({ action: 'start', id: 4 });
  entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[3].status, '合意');
  assert.equal(entries[3].surrenderSelection.skillId, 1);
  assert.deepEqual(entries[0], own);
  game.send({ action: 'quote', id: 4, quote: largeQuote }, null);
  entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[3].surrenderSelection, null);
  assert.deepEqual(entries[0], own);
});

test('スキル完成で保有を記録し、枠が満杯なら次の依頼で納入前に拒否する', () => {
  const game = createGame();
  for (let id = 1; id <= 3; id++) {
    game.chest[0] = { typeId: 'minecraft:stone', amount: 5, clone() { return { ...this }; } };
    game.send({ ...request(`技能${id}`), kind: 'skill' });
    game.send({ action: 'quote', id, quote }, null);
    game.send({ action: 'agree', id });
    game.send({ action: 'start', id });
    game.setTick(id * 12000);
    game.send({ action: 'complete', id, note: `技能${id}完成`, usedMaterials: completedUsage(game, id) }, null);
    const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[id - 1];
    assert.equal(entry.status, '完成');
    assert.equal(entry.skillActive, true);
  }
  game.chest[0] = { typeId: 'minecraft:stone', amount: 5, clone() { return { ...this }; } };
  game.send({ ...request('技能4'), kind: 'skill' });
  game.send({ action: 'quote', id: 4, quote }, null);
  game.send({ action: 'agree', id: 4 });
  game.send({ action: 'start', id: 4 });
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[3];
  assert.equal(entry.status, '合意');
  assert.equal(game.chest[0].amount, 5);
  assert.ok(game.messages.at(-1).includes('スキル枠が満杯'));
});

test('スキル完成後、同じ台帳の保有記録から別依頼の候補を選べる', () => {
  const game = createGame();
  game.send({ ...request('技能'), kind: 'skill', description: '水の合図' });
  game.send({ action: 'quote', id: 1, quote }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  game.setTick(12000);
  game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
  game.send(request('建設'));
  const largeQuote = { ...quote, scale: 4, axes: [{ name: '範囲', scale: 4 }], emeralds: 200, experience: 5, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 2, quote: largeQuote }, null);
  game.send({ action: 'candidates', id: 2 });
  assert.ok(game.messages.at(-1).includes('水の合図'));
  game.send({ action: 'select_surrender', id: 2, skillId: 1 });
  const entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[0].skillActive, true);
  assert.equal(entries[1].surrenderSelection.skillId, 1);
});

test('枠が満杯の低規模スキル依頼では本人の選択を着手時に手放し完成する', () => {
  const skills = [1, 2, 3].map((id) => ({ id, kind: 'skill', status: '完成', requester: '旅人', owner: '旅人', skillActive: true, description: `技能${id}` }));
  const game = createGame(skills);
  game.send({ ...request('新技能'), kind: 'skill' });
  game.send({ action: 'quote', id: 4, quote }, null);
  game.send({ action: 'candidates', id: 4 });
  assert.ok(game.messages.at(-1).includes('技能1'));
  assert.ok(!game.messages.at(-1).includes('minecraft:iron_pickaxe'));
  game.send({ action: 'select_surrender', id: 4, slot: 0 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[3].surrenderSelection, null);
  game.send({ action: 'select_surrender', id: 4, skillId: 1 });
  let entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[3].surrenderSelection.skillId, 1);
  assert.deepEqual(entries.slice(0, 3), skills);
  game.send({ action: 'agree', id: 4 });
  game.send({ action: 'start', id: 4 });
  entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[3].status, '工事中');
  assert.equal(entries[0].skillActive, false);
  assert.equal(entries[3].surrenderedSkill.skillId, 1);
  assert.equal(game.chest[0].amount, 1);
  game.setTick(12000);
  game.send({ action: 'complete', id: 4, note: '完成', usedMaterials: completedUsage(game, 4) }, null);
  entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[3].skillActive, true);
  assert.equal(entries.filter((item) => item.skillActive === true).length, 3);
});

test('手放したスキルの返却が未確認なら取消を完了しない', () => {
  const skills = [1, 2, 3].map((id) => ({ id, kind: 'skill', status: '完成', requester: '旅人', owner: '旅人', skillActive: true, description: `技能${id}` }));
  const game = createGame(skills);
  game.send({ ...request('新技能'), kind: 'skill' });
  game.send({ action: 'quote', id: 4, quote }, null);
  game.send({ action: 'select_surrender', id: 4, skillId: 1 });
  game.send({ action: 'agree', id: 4 });
  game.send({ action: 'start', id: 4 });
  game.send({ action: 'cancel', id: 4 });
  game.send({ action: 'confirm_cancel_usage', id: 4, note: '取消時点', usedMaterials: [{ typeId: 'minecraft:stone', amount: 3 }] }, null);
  game.send({ action: 'refund_cancel_materials', id: 4 });
  const before = game.props.get('autocity:creation_ledger');
  const entries = JSON.parse(before);
  assert.equal(entries[0].skillActive, false);
  assert.equal(entries[3].surrenderedSkill.skillId, 1);
  assert.equal(entries[3].cancellationRequest.materialRefund.status, '返却済み');
  game.send({ action: 'finish_cancel', id: 4 });
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  assert.equal(JSON.parse(before)[3].status, '工事中');
  game.send({ action: 'refund_cancel_skills', id: 4 });
  game.send({ action: 'confirm_cancel_skills', id: 4, unusedSkillIds: [1] });
  game.send({ action: 'confirm_cancel_skills', id: 4, unusedSkillIds: [2] }, null);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.send({ action: 'confirm_cancel_skills', id: 4, unusedSkillIds: [1] }, null);
  const confirmed = game.props.get('autocity:creation_ledger');
  game.send({ action: 'refund_cancel_skills', id: 4 }, { typeId: 'minecraft:player', name: '他人', sendMessage() {} });
  assert.equal(game.props.get('autocity:creation_ledger'), confirmed);
  const full = JSON.parse(confirmed);
  full.push({ id: 5, kind: 'skill', status: '完成', requester: '旅人', owner: '旅人', skillActive: true });
  game.props.set('autocity:creation_ledger', JSON.stringify(full));
  const fullLedger = game.props.get('autocity:creation_ledger');
  game.send({ action: 'refund_cancel_skills', id: 4 });
  assert.equal(game.props.get('autocity:creation_ledger'), fullLedger);
  game.props.set('autocity:creation_ledger', confirmed);
  game.setSaveFailure(true);
  game.send({ action: 'refund_cancel_skills', id: 4 });
  assert.equal(game.props.get('autocity:creation_ledger'), confirmed);
  game.setSaveFailure(false);
  game.send({ action: 'refund_cancel_skills', id: 4 });
  let refunded = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(refunded[0].skillActive, true);
  assert.deepEqual(refunded[3].cancellationRequest.skillRefund.skillIds, [1]);
  const savedRefund = game.props.get('autocity:creation_ledger');
  game.send({ action: 'refund_cancel_skills', id: 4 });
  assert.equal(game.props.get('autocity:creation_ledger'), savedRefund);
  game.send({ action: 'finish_cancel', id: 4 });
  refunded = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(refunded[3].status, '取消');
  game.send({ action: 'view', id: 4 });
  assert.ok(game.messages.at(-1).includes('取消'));
});

test('スキル枠の手放しは着手の保存失敗時に保有と材料を復元する', () => {
  const skills = [1, 2, 3].map((id) => ({ id, kind: 'skill', status: '完成', requester: '旅人', owner: '旅人', skillActive: true }));
  const game = createGame(skills);
  game.send({ ...request('新技能'), kind: 'skill' });
  game.send({ action: 'quote', id: 4, quote }, null);
  game.send({ action: 'select_surrender', id: 4, skillId: 1 });
  game.send({ action: 'agree', id: 4 });
  game.setSaveFailure('start');
  game.send({ action: 'start', id: 4 });
  const entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[0].skillActive, true);
  assert.equal(entries[3].status, '合意');
  assert.equal(entries[3].surrenderedSkill, undefined);
  assert.equal(game.chest[0].amount, 5);
});

test('低規模の候補選択は空き枠または不明な保有記録がある場合に受け付けない', () => {
  for (const states of [[true, true], [true, true, undefined]]) {
    const skills = states.map((active, index) => ({ id: index + 1, kind: 'skill', status: '完成', requester: '旅人', owner: '旅人', skillActive: active, description: `技能${index + 1}` }));
    const game = createGame(skills);
    const id = skills.length + 1;
    game.send({ ...request('新技能'), kind: 'skill' });
    game.send({ action: 'quote', id, quote }, null);
    const before = game.props.get('autocity:creation_ledger');
    game.send({ action: 'select_surrender', id, skillId: 1 });
    assert.equal(game.props.get('autocity:creation_ledger'), before);
  }
});

test('進行中のスキル依頼も枠に数えて本人が既存スキルを選択できる', () => {
  for (const status of ['工事中', '納入処理中']) {
    const skills = [1, 2].map((id) => ({ id, kind: 'skill', status: '完成', requester: '旅人', owner: '旅人', skillActive: true, description: `技能${id}` }));
    const pending = { id: 3, kind: 'skill', status, requester: '旅人' };
    const game = createGame([...skills, pending]);
    game.send({ ...request('新技能'), kind: 'skill' });
    game.send({ action: 'quote', id: 4, quote }, null);
    game.send({ action: 'candidates', id: 4 });
    assert.ok(game.messages.at(-1).includes('技能1'));
    game.send({ action: 'select_surrender', id: 4, skillId: 1 });
    const entries = JSON.parse(game.props.get('autocity:creation_ledger'));
    assert.equal(entries[3].surrenderSelection.skillId, 1);
    assert.deepEqual(entries.slice(0, 3), [...skills, pending]);
  }
});

test('スキルの候補表示と選択は持ち物を確認できなくても台帳に基づいて行う', () => {
  const skills = [1, 2, 3].map((id) => ({ id, kind: 'skill', status: '完成', requester: '旅人', owner: '旅人', skillActive: true, description: `技能${id}` }));
  const game = createGame(skills);
  const messages = [];
  const player = { typeId: 'minecraft:player', name: '旅人', sendMessage: (message) => messages.push(message), getComponent: () => undefined };
  game.send({ ...request('新技能'), kind: 'skill' }, player);
  game.send({ action: 'quote', id: 4, quote }, null);
  game.send({ action: 'candidates', id: 4 }, player);
  assert.ok(messages.at(-1).includes('技能1'));
  game.send({ action: 'select_surrender', id: 4, skillId: 1 }, player);
  const entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[3].surrenderSelection.skillId, 1);
  assert.deepEqual(entries.slice(0, 3), skills);

  game.send(request('大きな建設'), player);
  const largeQuote = { ...quote, scale: 4, axes: [{ name: '範囲', scale: 4 }], emeralds: 200, experience: 5, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 5, quote: largeQuote }, null);
  const before = game.props.get('autocity:creation_ledger');
  game.send({ action: 'candidates', id: 5 }, player);
  assert.ok(messages.at(-1).includes('持ち物）: 確認できません'));
  assert.ok(messages.at(-1).includes('技能1'));
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.send({ action: 'select_surrender', id: 5, slot: 0 }, player);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.send({ action: 'select_surrender', id: 5, skillId: 1 }, player);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[4].surrenderSelection.skillId, 1);
});

test('枠満杯時の候補選択は依頼者本人とスキル依頼に限り、保存失敗では選択を残さない', () => {
  const skills = [1, 2, 3].map((id) => ({ id, kind: 'skill', status: '完成', requester: '旅人', owner: '旅人', skillActive: true, description: `技能${id}` }));
  const game = createGame(skills);
  game.send({ ...request('新技能'), kind: 'skill' });
  game.send({ action: 'quote', id: 4, quote }, null);
  const before = game.props.get('autocity:creation_ledger');
  game.send({ action: 'select_surrender', id: 4, skillId: 1 }, { typeId: 'minecraft:player', name: '他人', sendMessage() {} });
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.setSaveFailure(true);
  game.send({ action: 'select_surrender', id: 4, skillId: 1 });
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.setSaveFailure(false);
  game.send({ action: 'select_surrender', id: 4, skillId: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[3].surrenderSelection.skillId, 1);

  game.send(request('建設'));
  game.send({ action: 'quote', id: 5, quote }, null);
  const constructionBefore = game.props.get('autocity:creation_ledger');
  game.send({ action: 'select_surrender', id: 5, skillId: 1 });
  assert.equal(game.props.get('autocity:creation_ledger'), constructionBefore);
});

test('保有状態が不明なスキル完成記録は候補にせず、新規スキルの着手を拒否する', () => {
  const old = { id: 1, kind: 'skill', status: '完成', requester: '旅人', owner: '旅人', description: '旧技能' };
  const game = createGame([old]);
  game.send({ ...request('新技能'), kind: 'skill' });
  game.send({ action: 'quote', id: 2, quote }, null);
  game.send({ action: 'agree', id: 2 });
  game.send({ action: 'start', id: 2 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[1].status, '合意');
  assert.equal(game.chest[0].amount, 5);
  assert.ok(game.messages.at(-1).includes('保有状態を確認できません'));
  game.send(request('大きな建設'));
  const largeQuote = { ...quote, scale: 4, axes: [{ name: '範囲', scale: 4 }], emeralds: 200, experience: 5, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 3, quote: largeQuote }, null);
  game.send({ action: 'candidates', id: 3 });
  assert.ok(!game.messages.at(-1).includes('旧技能'));
});


test('共有地の同意は依頼と見積もりに紐づく住民 belief を経て納入と完成へ進む', () => {
  const game = createGame();
  game.addResident('カイト');
  game.send(request('共有橋'));
  const sharedQuote = { ...quote, scale: 3, axes: [{ name: '範囲', scale: 3 }], emeralds: 1, experience: 1, days: 2, shared: true, ownership: '街', occupation: '広場を2日間', residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: sharedQuote }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
  assert.equal(game.chest[0].amount, 5);
  game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
  game.send({ action: 'start', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '工事中');
  game.setTick(48000);
  game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '完成');
});

test('舞台調整から依頼の同意を注入しても着手条件を迂回できず、本人の通常手続きは進む', () => {
  const game = createGame();
  const resident = game.addResident('カイト');
  game.send(request('共有橋'));
  const sharedQuote = { ...quote, scale: 3, axes: [{ name: '範囲', scale: 3 }], emeralds: 1, experience: 1, days: 2, shared: true, ownership: '街', occupation: '広場を2日間', residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: sharedQuote }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'request_consent', id: 1 });
  game.injectClaim({ claimId: 'creation_consent_1_1', target: 'カイト', strength: 1 });
  assert.equal(JSON.parse(resident.getDynamicProperty('autocity:brain')).beliefs.creation_consent_1_1.strength, 0.54);
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
  assert.equal(game.chest[0].amount, 5);
  assert.equal(game.chest[1].amount, 1);
  assert.equal(game.getXp(), 50);
  game.tell('カイト 創造同意#1:1');
  game.send({ action: 'start', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '工事中');
  game.setTick(48000);
  game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '完成');
});

test('再見積もりでは以前の同意を利用できない', () => {
  const game = createGame(); game.addResident('カイト'); game.send(request('共有橋'));
  const q = { ...quote, scale: 3, axes: [{ name: '範囲', scale: 3 }], emeralds: 1, experience: 1, days: 2, shared: true, ownership: '街', occupation: '広場', residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: q }, null); game.send({ action: 'agree', id: 1 }); game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
  game.send({ action: 'quote', id: 1, quote: q }, null); game.send({ action: 'agree', id: 1 });
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
  assert.equal(game.chest[0].amount, 5);
});

test('第4規模の見積もりは6日を保存・表示し、保存した期間を経て完成する', () => {
  const game = createGame();
  game.addResident('カイト');
  game.send(request('第4規模の期間'));
  const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 6, maintenance: '燃料', residents: ['カイト'] };
  for (const days of [0, -1]) {
    game.send({ action: 'quote', id: 1, quote: { ...q, days } }, null);
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '受付');
  }
  game.send({ action: 'quote', id: 1, quote: q }, null);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].quote.days, 6);
  assert.ok(game.messages.some(message => message.includes('1週間規模')));
  assert.ok(game.getSign().includes('影響'));
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 1 });
  let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '工事中');
  game.setTick(6 * 24000 - 1);
  game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '工事中');
  game.setTick(6 * 24000);
  game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '完成');
  assert.equal(entry.quote.days, 6);
});

test('着手前の関係住民の同意撤回後は再見積もりと新たな同意が必要', () => {
  const game = createGame();
  const resident = game.addResident('カイト');
  game.send(request('着手前の撤回'));
  const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: q }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'request_consent', id: 1 });
  game.send({ action: 'withdraw_consent', id: 1, quoteRevision: 1 }, resident);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
  game.send({ action: 'withdraw_consent', id: 1, quoteRevision: 1 }, resident);
  let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '受付');
  assert.equal(entry.agreement, null);
  assert.equal(entry.consentWithdrawalHistory[0].consentWithdrawal.resident, 'カイト');
  assert.ok(game.getSign().includes('再見積もり待ち'));
  assert.equal(game.chest[0].amount, 5);
  assert.equal(game.getXp(), 50);
  game.send({ action: 'start', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '受付');
  game.send({ action: 'quote', id: 1, quote: q }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'request_consent', id: 1 });
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:2');
  game.send({ action: 'start', id: 1 });
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '工事中');
  assert.equal(entry.quoteRevision, 2);
});

test('第4規模では関係住民全員の当該見積もりへの belief が必要', () => {
  const game = createGame();
  game.addResident('カイト'); game.addResident('アオイ');
  game.send(request('街の設備'));
  const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', residents: ['カイト', 'アオイ'] };
  game.send({ action: 'quote', id: 1, quote: q }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
  assert.equal(game.chest[0].amount, 5);
  for (let i = 0; i < 4; i++) game.tell('アオイ 創造同意#1:1');
  game.send({ action: 'start', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '工事中');
});

test('第5規模は住民の同意と納入物が揃っても集落同意を確認できなければ消費しない', () => {
  for (const kind of ['construction', 'skill']) {
    const game = createGame();
    const resident = game.addResident('カイト');
    game.send({ ...request('柱の設備'), kind });
    const q = { ...quote, scale: 5, axes: [{ name: '影響', scale: 5 }], emeralds: 1, experience: 1, days: 90, maintenance: '燃料', surrender: true, residents: ['カイト'] };
    game.send({ action: 'quote', id: 1, quote: q }, null);
    game.send({ action: 'select_surrender', id: 1, slot: 0 });
    game.send({ action: 'agree', id: 1 });
    game.send({ action: 'request_consent', id: 1 });
    for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
    assert.ok(JSON.parse(resident.getDynamicProperty('autocity:brain')).beliefs.creation_consent_1_1.strength >= 0.55);
    game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
    const before = game.props.get('autocity:creation_ledger');
    game.send({ action: 'start', id: 1, slot: 0 });
    assert.equal(game.props.get('autocity:creation_ledger'), before);
    assert.equal(game.chest[0].amount, 5);
    assert.equal(game.chest[1].amount, 1);
    assert.equal(game.getXp(), 50);
    assert.equal(game.inventory[0].typeId, 'minecraft:iron_pickaxe');
    assert.ok(game.messages.at(-1).includes('集落の同意'));
  }
});

test('ハルノの第5規模は住民と集落の同意と納入後に着手し時間を経て完成する', () => {
  for (const kind of ['construction', 'skill']) {
    const game = createGame();
    for (const name of ['アオイ', 'テツヤ', 'シオリ', 'カイト', 'メグ', 'ソウタ', 'リツ', 'ダイチ']) game.addResident(name);
    game.send({ ...request('柱の設備'), location: 'ハルノ', kind });
    const q = { ...quote, scale: 5, axes: [{ name: '影響', scale: 5 }], emeralds: 1, experience: 1, days: 89, maintenance: '燃料', surrender: true, residents: ['カイト'] };
    game.send({ action: 'quote', id: 1, quote: q }, null);
    game.send({ action: 'select_surrender', id: 1, slot: 0 });
    game.send({ action: 'agree', id: 1 });
    game.send({ action: 'request_consent', id: 1 });
    for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
    for (const name of ['アオイ', 'テツヤ', 'シオリ', 'カイト']) for (let i = 0; i < 4; i++) game.tell(`${name} 集落同意#1:1`);
    game.setTick(12000); game.evening();
    game.send({ action: 'start', id: 1, slot: 0 });
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
    assert.equal(game.chest[0].amount, 5);
    assert.equal(game.getXp(), 50);
    assert.equal(game.inventory[0].typeId, 'minecraft:iron_pickaxe');
    for (let i = 0; i < 4; i++) game.tell('メグ 集落同意#1:1');
    game.setTick(36000); game.evening();
    let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
    assert.equal(entry.settlementConsent.settlement, 'ハルノ');
    assert.equal(entry.settlementConsent.supporting.length, 5);
    game.send({ action: 'start', id: 1, slot: 0 });
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
    assert.equal(game.chest[0].amount, 5);
    assert.equal(game.getXp(), 50);
    assert.equal(game.inventory[0].typeId, 'minecraft:iron_pickaxe');
    game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
    game.send({ action: 'start', id: 1, slot: 0 });
    entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
    assert.equal(entry.status, '工事中');
    assert.equal(game.chest[0].amount, 1);
    assert.equal(game.getXp(), 49);
    assert.equal(game.inventory[0], undefined);
    game.setTick(36000 + 89 * 24000 - 1); game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '工事中');
    game.setTick(36000 + 89 * 24000); game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
    entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
    assert.equal(entry.status, '完成');
    assert.equal(entry.settlementConsent.quoteRevision, 1);
    game.send({ action: 'view', id: 1 });
    assert.ok(game.messages.at(-1).includes('settlementConsent'));
  }
});

test('第5規模の再見積もりでは前の集落同意を使えない', () => {
  const game = createGame();
  for (const name of ['アオイ', 'テツヤ', 'シオリ', 'カイト', 'メグ', 'ソウタ', 'リツ', 'ダイチ']) game.addResident(name);
  game.send({ ...request('柱の設備'), location: 'ハルノ' });
  const q = { ...quote, scale: 5, axes: [{ name: '影響', scale: 5 }], emeralds: 1, experience: 1, days: 90, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: q }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'request_consent', id: 1 });
  for (const name of ['アオイ', 'テツヤ', 'シオリ', 'カイト', 'メグ']) for (let i = 0; i < 4; i++) game.tell(`${name} 集落同意#1:1`);
  game.setTick(12000); game.evening();
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].settlementConsent.quoteRevision, 1);
  game.send({ action: 'quote', id: 1, quote: q }, null);
  game.send({ action: 'select_surrender', id: 1, slot: 0 });
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:2');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 1, slot: 0 });
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.quoteRevision, 2);
  assert.equal(entry.status, '合意');
  assert.equal(game.chest[0].amount, 5);
  assert.equal(game.getXp(), 50);
  assert.equal(game.inventory[0].typeId, 'minecraft:iron_pickaxe');
});


test('見積もり番号が10になっても番号1の話題と混同しない', () => {
  const game = createGame(); game.addResident('カイト'); game.send(request('共有橋'));
  const q = { ...quote, scale: 3, axes: [{ name: '範囲', scale: 3 }], emeralds: 1, experience: 1, days: 2, shared: true, ownership: '街', occupation: '広場', residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: q }, null); game.send({ action: 'agree', id: 1 }); game.send({ action: 'request_consent', id: 1 });
  for (let i = 2; i <= 10; i++) game.send({ action: 'quote', id: 1, quote: q }, null);
  game.send({ action: 'agree', id: 1 }); game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:10');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '工事中');
});


test('関係住民の同意撤回後に返却を確認して同じ依頼を着手前に戻す', () => {
  const game = createGame(); const resident = game.addResident('カイト'); const other = game.addResident('アオイ');
  game.send(request('共有橋'));
  const q = { ...quote, scale: 3, axes: [{ name: '範囲', scale: 3 }], emeralds: 1, experience: 1, days: 2, shared: true, ownership: '街', occupation: '広場', residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: q }, null); game.send({ action: 'agree', id: 1 }); game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } }; game.send({ action: 'start', id: 1 });
  const before = game.props.get('autocity:creation_ledger');
  game.send({ action: 'withdraw_consent', id: 1, quoteRevision: 1 }, other);
  game.send({ action: 'withdraw_consent', id: 1, quoteRevision: 2 }, resident);
  game.send({ action: 'withdraw_consent', id: 2, quoteRevision: 1 }, resident);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.send({ action: 'withdraw_consent', id: 1, quoteRevision: 1 }, resident);
  let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.cancellationRequest.consentWithdrawal.resident, 'カイト');
  game.send({ action: 'finish_cancel', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '工事中');
  game.send({ action: 'confirm_cancel_usage', id: 1, note: '撤回時点', usedMaterials: [{ typeId: 'minecraft:stone', amount: 0 }], usedPayment: { emeralds: 0, experience: 0 } }, null);
  game.send({ action: 'refund_cancel_materials', id: 1 }); game.send({ action: 'refund_cancel_payment', id: 1 });
  game.send({ action: 'finish_cancel', id: 1 });
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '受付'); assert.equal(entry.agreement, null);
  assert.equal(entry.consentWithdrawalHistory[0].consentWithdrawal.claimId, 'creation_consent_1_1');
  assert.equal(entry.consentWithdrawalHistory[0].materialRefund.status, '返却済み');
  assert.equal(entry.consentWithdrawalHistory[0].paymentRefund.status, '返却済み');
  game.send({ action: 'start', id: 1 }); assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '受付');
  game.send({ action: 'view', id: 1 }); assert.ok(game.messages.at(-1).includes('受付'));
  game.send({ action: 'quote', id: 1, quote: q }, null);
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.quoteRevision, 2);
  game.send({ action: 'agree', id: 1 });
  game.chest[0] = { typeId: 'minecraft:stone', amount: 4, clone() { return { ...this }; } };
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  const beforeNewConsent = game.props.get('autocity:creation_ledger');
  game.send({ action: 'start', id: 1 });
  assert.equal(game.props.get('autocity:creation_ledger'), beforeNewConsent);
  assert.equal(game.chest[0].amount, 4); assert.equal(game.chest[1].amount, 1); assert.equal(game.getXp(), 50);
  game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:2');
  game.send({ action: 'start', id: 1 });
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.id, 1); assert.equal(entry.status, '工事中'); assert.equal(entry.quoteRevision, 2);
  assert.equal(entry.consentWithdrawalHistory[0].consentWithdrawal.claimId, 'creation_consent_1_1');
  assert.equal(game.chest[0], undefined); assert.equal(game.chest[1], undefined); assert.equal(game.getXp(), 49);
});

for (const terminal of ['progress', 'complete', 'confirm_cancel_usage']) test(`同意撤回後の再着手では過去の使用量に妨げられず ${terminal} を記録する`, () => {
  const game = createGame(); const resident = game.addResident('カイト');
  const entry = () => JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  const materials = (amount) => [{ typeId: 'minecraft:stone', amount }];
  const q = { ...quote, scale: 3, axes: [{ name: '範囲', scale: 3 }], emeralds: 1, experience: 1, days: 2, shared: true, ownership: '街', occupation: '広場', residents: ['カイト'] };
  game.send(request('再着手')); game.send({ action: 'quote', id: 1, quote: q }, null);
  game.send({ action: 'agree', id: 1 }); game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 1 });
  game.send({ action: 'progress', id: 1, note: '前の工事', usedMaterials: materials(2) }, null);
  game.send({ action: 'withdraw_consent', id: 1, quoteRevision: 1 }, resident);
  game.send({ action: 'confirm_cancel_usage', id: 1, note: '撤回', usedMaterials: materials(2), usedPayment: { emeralds: 0, experience: 0 } }, null);
  game.send({ action: 'refund_cancel_materials', id: 1 }); game.send({ action: 'refund_cancel_payment', id: 1 }); game.send({ action: 'finish_cancel', id: 1 });
  assert.equal(entry().status, '受付');
  game.send({ action: 'quote', id: 1, quote: q }, null); game.send({ action: 'agree', id: 1 }); game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:2');
  game.chest[0] = { typeId: 'minecraft:stone', amount: 4, clone() { return { ...this }; } };
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 1 });
  assert.equal(entry().status, '工事中');
  if (terminal === 'confirm_cancel_usage') game.send({ action: 'cancel', id: 1 });
  if (terminal === 'complete') game.setTick(2 * 24000);
  game.send({ action: terminal, id: 1, note: '新しい工事の使用量', usedMaterials: materials(0) }, null);
  const result = entry();
  if (terminal === 'complete') {
    assert.equal(result.status, '完成');
    assert.deepEqual(result.completion.usageConfirmation.usedMaterials, materials(0));
  } else if (terminal === 'confirm_cancel_usage') {
    assert.equal(result.status, '工事中');
    assert.deepEqual(result.cancellationRequest.usageConfirmation.usedMaterials, materials(0));
  } else {
    assert.deepEqual(result.progress.map((report) => report.usedMaterials[0].amount), [2, 0]);
    game.send({ action: 'progress', id: 1, note: '累計', usedMaterials: materials(2) }, null);
    const beforeDecrease = game.props.get('autocity:creation_ledger');
    game.send({ action: 'progress', id: 1, note: '減少', usedMaterials: materials(1) }, null);
    assert.equal(game.props.get('autocity:creation_ledger'), beforeDecrease);
  }
  assert.equal(result.progress[0].usedMaterials[0].amount, 2);
});

test('着手後に住民 belief が低下すると完成を拒否し、同意が戻れば同じ依頼を完成できる', () => {
  const game = createGame(); const resident = game.addResident('カイト'); game.send(request('共有橋'));
  const q = { ...quote, scale: 3, axes: [{ name: '範囲', scale: 3 }], emeralds: 1, experience: 1, days: 2, shared: true, ownership: '街', occupation: '広場', residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: q }, null); game.send({ action: 'agree', id: 1 }); game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } }; game.send({ action: 'start', id: 1 });
  const brain = JSON.parse(resident.getDynamicProperty('autocity:brain')); brain.beliefs.creation_consent_1_1.strength = 0.4; resident.setDynamicProperty('autocity:brain', JSON.stringify(brain));
  game.setTick(48000);
  const before = game.props.get('autocity:creation_ledger');
  game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  assert.equal(JSON.parse(before)[0].status, '工事中');
  assert.equal(game.chest[0].amount, 1);
  assert.equal(game.chest[1], undefined);
  assert.equal(game.getXp(), 49);
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
  assert.ok(JSON.parse(resident.getDynamicProperty('autocity:brain')).beliefs.creation_consent_1_1.strength >= 0.55);
  game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.id, 1);
  assert.equal(entry.status, '完成');
  assert.equal(entry.owner, '街');
  assert.equal(game.chest[0].amount, 1);
  assert.equal(game.chest[1], undefined);
  assert.equal(game.getXp(), 49);
});


test('第4規模で本人が選んだ持ち物を同意と納入後に手放し記録する', () => {
  const game = createGame(); game.addResident('カイト'); game.send(request('設備'));
  const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: q }, null);
  game.send({ action: 'select_surrender', id: 1, slot: 0 }); game.send({ action: 'agree', id: 1 });
  game.send({ action: 'start', id: 1, slot: 0 }); assert.ok(game.inventory[0]); assert.equal(game.chest[0].amount, 5);
  game.send({ action: 'request_consent', id: 1 }); for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 1, slot: 0 });
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '工事中'); assert.equal(entry.surrendered.typeId, 'minecraft:iron_pickaxe'); assert.equal(entry.surrendered.by, '旅人'); assert.equal(game.inventory[0], undefined);
  game.setTick(7 * 24000); game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
  const completed = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(completed.status, '完成');
  assert.equal(completed.surrendered.disposal, '完了');
  assert.equal(game.storedItems[0], undefined);
});

test('第4規模の手放しと満杯スキル枠の手放しは別々に選び記録する', () => {
  const skills = [1, 2, 3].map((id) => ({ id, kind: 'skill', status: '完成', requester: '旅人', owner: '旅人', skillActive: true, description: `技能${id}` }));
  const game = createGame(skills); game.addResident('カイト'); game.send({ ...request('新技能'), kind: 'skill' });
  const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 4, quote: q }, null); game.send({ action: 'select_surrender', id: 4, skillId: 1 });
  game.send({ action: 'select_surrender', id: 4, purpose: 'skill_slot', skillId: 2 }); game.send({ action: 'agree', id: 4 }); game.send({ action: 'request_consent', id: 4 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#4:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } }; game.send({ action: 'start', id: 4 });
  let entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[3].status, '工事中'); assert.equal(entries[0].skillActive, false); assert.equal(entries[1].skillActive, false);
  assert.equal(entries[3].surrendered.skillId, 1); assert.equal(entries[3].surrenderedSkill.skillId, 2);
  game.setTick(7 * 24000); game.send({ action: 'complete', id: 4, note: '完成', usedMaterials: completedUsage(game, 4) }, null);
  entries = JSON.parse(game.props.get('autocity:creation_ledger')); assert.equal(entries[3].skillActive, true);
});

test('対価と枠に手放した二つの未使用スキルを返却して取消を完了する', () => {
  const skills = [1, 2, 3].map((id) => ({ id, kind: 'skill', status: '完成', requester: '旅人', owner: '旅人', skillActive: true }));
  const game = createGame(skills); game.addResident('カイト'); game.send({ ...request('新技能'), kind: 'skill' });
  const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 4, quote: q }, null);
  game.send({ action: 'select_surrender', id: 4, skillId: 1 });
  game.send({ action: 'select_surrender', id: 4, purpose: 'skill_slot', skillId: 2 });
  game.send({ action: 'agree', id: 4 }); game.send({ action: 'request_consent', id: 4 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#4:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 4 });
  let entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[3].status, '工事中'); assert.equal(entries[0].skillActive, false); assert.equal(entries[1].skillActive, false);
  game.send({ action: 'cancel', id: 4 });
  game.send({ action: 'confirm_cancel_usage', id: 4, note: '取消時点', usedMaterials: [{ typeId: 'minecraft:stone', amount: 3 }], usedPayment: { emeralds: 0, experience: 0 } }, null);
  game.send({ action: 'refund_cancel_materials', id: 4 }); game.send({ action: 'refund_cancel_payment', id: 4 });
  const before = game.props.get('autocity:creation_ledger');
  game.send({ action: 'confirm_cancel_skills', id: 4, unusedSkillIds: [1] }, null);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.send({ action: 'confirm_cancel_skills', id: 4, unusedSkillIds: [1, 2] }, null);
  game.send({ action: 'refund_cancel_skills', id: 4 }); game.send({ action: 'finish_cancel', id: 4 });
  entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[0].skillActive, true); assert.equal(entries[1].skillActive, true);
  assert.deepEqual(entries[3].cancellationRequest.skillRefund.skillIds, [1, 2]);
  assert.equal(entries[3].status, '取消');
  game.send({ action: 'view', id: 4 }); assert.ok(game.messages.at(-1).includes('取消'));
});

test('取消時に使用済みと未使用のスキルを区別し未使用だけ返却する', () => {
  const skills = [1, 2, 3].map((id) => ({ id, kind: 'skill', status: '完成', requester: '旅人', owner: '旅人', skillActive: true }));
  const game = createGame(skills); game.addResident('カイト'); game.send({ ...request('新技能'), kind: 'skill' });
  const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 4, quote: q }, null); game.send({ action: 'select_surrender', id: 4, skillId: 1 });
  game.send({ action: 'select_surrender', id: 4, purpose: 'skill_slot', skillId: 2 }); game.send({ action: 'agree', id: 4 }); game.send({ action: 'request_consent', id: 4 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#4:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } }; game.send({ action: 'start', id: 4 }); game.send({ action: 'cancel', id: 4 });
  game.send({ action: 'confirm_cancel_usage', id: 4, note: '取消時点', usedMaterials: [{ typeId: 'minecraft:stone', amount: 3 }], usedPayment: { emeralds: 0, experience: 0 } }, null);
  game.send({ action: 'refund_cancel_materials', id: 4 }); game.send({ action: 'refund_cancel_payment', id: 4 });
  const before = game.props.get('autocity:creation_ledger');
  game.send({ action: 'confirm_cancel_skills', id: 4, unusedSkillIds: [2], usedSkillIds: [2] }, null);
  game.send({ action: 'confirm_cancel_skills', id: 4, unusedSkillIds: [2], usedSkillIds: [9] }, null);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.send({ action: 'confirm_cancel_skills', id: 4, unusedSkillIds: [2], usedSkillIds: [1] }, null);
  game.send({ action: 'refund_cancel_skills', id: 4 }); game.send({ action: 'finish_cancel', id: 4 });
  const entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[0].skillActive, false); assert.equal(entries[1].skillActive, true);
  assert.deepEqual(entries[3].cancellationRequest.skillConfirmation.usedSkillIds, [1]);
  assert.deepEqual(entries[3].cancellationRequest.skillRefund.skillIds, [2]); assert.equal(entries[3].status, '取消');
});

test('構築依頼の返却枠を保ち、別のスキル完成後も同意撤回で復帰できる', () => {
  const skills = [1, 2, 3].map((id) => ({ id, kind: 'skill', status: '完成', requester: '旅人', owner: '旅人', skillActive: true }));
  const game = createGame(skills); const resident = game.addResident('カイト');
  const entries = () => JSON.parse(game.props.get('autocity:creation_ledger'));
  const active = () => entries().filter((item) => item.skillActive === true).length;
  const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send(request('構築')); game.send({ action: 'quote', id: 4, quote: q }, null);
  game.send({ action: 'select_surrender', id: 4, skillId: 1 }); game.send({ action: 'agree', id: 4 });
  game.send({ action: 'request_consent', id: 4 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#4:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 4 });
  assert.equal(entries()[3].status, '工事中'); assert.equal(active(), 2);
  game.send({ ...request('別の技能'), kind: 'skill' }); game.send({ action: 'quote', id: 5, quote }, null); game.send({ action: 'agree', id: 5 });
  game.chest[0] = { typeId: 'minecraft:stone', amount: 4, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 5 });
  assert.equal(entries()[4].status, '合意'); assert.equal(game.chest[0].amount, 4);
  game.send({ action: 'select_surrender', id: 5, skillId: 2 }); game.send({ action: 'start', id: 5 });
  assert.equal(entries()[4].status, '工事中'); assert.equal(active(), 1);
  game.setTick(12000); game.send({ action: 'complete', id: 5, note: '完成', usedMaterials: completedUsage(game, 5) }, null);
  assert.equal(entries()[4].status, '完成'); assert.equal(active(), 2);
  game.send({ action: 'withdraw_consent', id: 4, quoteRevision: 1 }, resident);
  game.send({ action: 'confirm_cancel_usage', id: 4, note: '撤回', usedMaterials: [{ typeId: 'minecraft:stone', amount: 0 }], usedPayment: { emeralds: 0, experience: 0 } }, null);
  game.send({ action: 'refund_cancel_materials', id: 4 }); game.send({ action: 'refund_cancel_payment', id: 4 });
  game.send({ action: 'confirm_cancel_skills', id: 4, unusedSkillIds: [1] }, null);
  game.send({ action: 'refund_cancel_skills', id: 4 }); game.send({ action: 'finish_cancel', id: 4 });
  assert.equal(entries()[3].status, '受付'); assert.equal(entries()[0].skillActive, true); assert.equal(active(), 3);
});

test('同意撤回時は使用報告を残して対価とスキルを全て返却する', () => {
  const skills = [1, 2, 3].map((id) => ({ id, kind: 'skill', status: '完成', requester: '旅人', owner: '旅人', skillActive: true }));
  const game = createGame(skills); const resident = game.addResident('カイト');
  game.send({ ...request('新技能'), kind: 'skill' });
  const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 2, experience: 2, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 4, quote: q }, null);
  game.send({ action: 'select_surrender', id: 4, skillId: 1 });
  game.send({ action: 'select_surrender', id: 4, purpose: 'skill_slot', skillId: 2 });
  game.send({ action: 'agree', id: 4 }); game.send({ action: 'request_consent', id: 4 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#4:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 2, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 4 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[3].status, '工事中');
  game.send({ action: 'withdraw_consent', id: 4, quoteRevision: 1 }, resident);
  game.send({ action: 'confirm_cancel_usage', id: 4, note: '撤回時点', usedMaterials: [{ typeId: 'minecraft:stone', amount: 3 }], usedPayment: { emeralds: 1, experience: 1 } }, null);
  game.send({ action: 'refund_cancel_materials', id: 4 }); game.send({ action: 'refund_cancel_payment', id: 4 });
  game.send({ action: 'confirm_cancel_skills', id: 4, unusedSkillIds: [2], usedSkillIds: [1] }, null);
  game.send({ action: 'finish_cancel', id: 4 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[3].status, '工事中');
  game.send({ action: 'refund_cancel_skills', id: 4 }); game.send({ action: 'finish_cancel', id: 4 });
  const entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  const history = entries[3].consentWithdrawalHistory[0];
  assert.equal(entries[3].status, '受付'); assert.equal(entries[0].skillActive, true); assert.equal(entries[1].skillActive, true);
  assert.deepEqual(history.skillConfirmation.usedSkillIds, [1]); assert.deepEqual(history.skillRefund.skillIds, [1, 2]);
  assert.deepEqual(history.usageConfirmation.usedPayment, { emeralds: 1, experience: 1 });
  assert.equal(history.paymentRefund.emeralds, 2); assert.equal(history.paymentRefund.experience, 2);
  assert.equal(history.materialRefund.materials[0].amount, 4); assert.equal(game.getXp(), 50);
  assert.equal(game.inventory.filter((item) => item?.typeId === 'minecraft:emerald').reduce((sum, item) => sum + item.amount, 0), 2);
  assert.equal(game.inventory.filter((item) => item?.typeId === 'minecraft:stone').reduce((sum, item) => sum + item.amount, 0), 4);
});

test('同意撤回で使用済みと報告したスキルも全て返却する', () => {
  const skills = [1, 2, 3].map((id) => ({ id, kind: 'skill', status: '完成', requester: '旅人', owner: '旅人', skillActive: true }));
  const game = createGame(skills); const resident = game.addResident('カイト');
  game.send({ ...request('新技能'), kind: 'skill' });
  const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 4, quote: q }, null);
  game.send({ action: 'select_surrender', id: 4, skillId: 1 });
  game.send({ action: 'select_surrender', id: 4, purpose: 'skill_slot', skillId: 2 });
  game.send({ action: 'agree', id: 4 }); game.send({ action: 'request_consent', id: 4 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#4:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 4 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[3].status, '工事中');
  game.send({ action: 'withdraw_consent', id: 4, quoteRevision: 1 }, resident);
  game.send({ action: 'confirm_cancel_usage', id: 4, note: '撤回時点', usedMaterials: [{ typeId: 'minecraft:stone', amount: 3 }], usedPayment: { emeralds: 1, experience: 1 } }, null);
  game.send({ action: 'refund_cancel_materials', id: 4 }); game.send({ action: 'refund_cancel_payment', id: 4 });
  game.send({ action: 'confirm_cancel_skills', id: 4, unusedSkillIds: [], usedSkillIds: [1, 2] }, null);
  game.send({ action: 'finish_cancel', id: 4 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[3].status, '工事中');
  game.send({ action: 'refund_cancel_skills', id: 4 }); game.send({ action: 'finish_cancel', id: 4 });
  const entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  const history = entries[3].consentWithdrawalHistory[0];
  assert.equal(entries[3].status, '受付'); assert.equal(entries[0].skillActive, true); assert.equal(entries[1].skillActive, true);
  assert.deepEqual(history.skillConfirmation.usedSkillIds, [1, 2]); assert.deepEqual(history.skillRefund.skillIds, [1, 2]);
  assert.equal(history.consentWithdrawal.claimId, 'creation_consent_4_1');
});

test('選択後に持ち物が変わった場合は対価を消費せず着手しない', () => {
  const game = createGame(); game.addResident('カイト'); game.send(request('設備'));
  const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: q }, null); game.send({ action: 'select_surrender', id: 1, slot: 0 }); game.send({ action: 'agree', id: 1 }); game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
  game.inventory[0] = { typeId: 'minecraft:diamond', amount: 1 }; game.chest[1] = { typeId: 'minecraft:emerald', amount: 1 };
  game.send({ action: 'start', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意'); assert.equal(game.inventory[0].typeId, 'minecraft:diamond'); assert.equal(game.chest[0].amount, 5);
});

test('交換後は旧選択だけの着手を拒み本人の最終選択を保管し返却する', () => {
  const game = createGame();
  game.addResident('カイト');
  game.send(request('道具の選択'));
  const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  const tool = (damage) => ({ typeId: 'minecraft:iron_pickaxe', amount: 1, nameTag: '古い道具', getComponent(id) { return id === 'minecraft:durability' ? { damage, maxDurability: 250 } : undefined; }, clone() { return tool(damage); } });
  game.inventory[0] = tool(10);
  game.send({ action: 'quote', id: 1, quote: q }, null);
  game.send({ action: 'select_surrender', id: 1, slot: 0 });
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.inventory[0] = tool(20);
  game.send({ action: 'start', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
  assert.equal(game.inventory[0].getComponent('minecraft:durability').damage, 20);
  assert.equal(game.chest[0].amount, 5);
  assert.equal(game.chest[1].amount, 1);
  assert.equal(game.getXp(), 50);
  assert.equal(game.storedItems[0], undefined);
  game.send({ action: 'start', id: 1, slot: 0 });
  let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '工事中');
  assert.equal(game.inventory[0], undefined);
  assert.equal(game.storedItems[entry.surrendered.storageSlot].getComponent('minecraft:durability').damage, 20);
  game.send({ action: 'cancel', id: 1 });
  game.send({ action: 'confirm_cancel_usage', id: 1, note: '取消', usedMaterials: [{ typeId: 'minecraft:stone', amount: 0 }], usedPayment: { emeralds: 0, experience: 0 } }, null);
  game.send({ action: 'confirm_cancel_item', id: 1, used: false }, null);
  game.send({ action: 'refund_cancel_item', id: 1 });
  entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.cancellationRequest.itemRefund.status, '返却済み');
  assert.equal(game.inventory[0].getComponent('minecraft:durability').damage, 20);
  assert.equal(game.storedItems[entry.surrendered.storageSlot], undefined);
});

test('着手時に明示したスロットの品物を保管する', () => {
  const game = createGame(); game.addResident('カイト'); game.send(request('最終選択'));
  const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.inventory[1] = { typeId: 'minecraft:diamond', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'quote', id: 1, quote: q }, null);
  game.send({ action: 'select_surrender', id: 1, slot: 0 });
  assert.equal(game.inventory[0].typeId, 'minecraft:iron_pickaxe');
  game.send({ action: 'agree', id: 1 }); game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 1, slot: 1 });
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '工事中');
  assert.equal(game.inventory[0]?.typeId, 'minecraft:iron_pickaxe');
  assert.equal(game.inventory[1], undefined);
  assert.equal(game.storedItems[entry.surrendered.storageSlot].typeId, 'minecraft:diamond');
});

test('候補を事前に選ばなくても着手時に品物を明示できる', () => {
  const game = createGame(); game.addResident('カイト'); game.send(request('着手時の選択'));
  const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: q }, null);
  game.send({ action: 'agree', id: 1 }); game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 1, slot: 0 });
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '工事中');
  assert.equal(game.inventory[0], undefined);
  assert.equal(game.storedItems[entry.surrendered.storageSlot].typeId, 'minecraft:iron_pickaxe');
});

for (const slot of [-1, 4, 1]) {
  test(`着手時に不正または空の品物スロット ${slot} を指定すると対価を消費しない`, () => {
    const game = createGame(); game.addResident('カイト'); game.send(request('品物の最終選択'));
    const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
    game.send({ action: 'quote', id: 1, quote: q }, null);
    game.send({ action: 'select_surrender', id: 1, slot: 0 });
    game.send({ action: 'agree', id: 1 }); game.send({ action: 'request_consent', id: 1 });
    for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
    game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
    const before = game.props.get('autocity:creation_ledger');
    game.send({ action: 'start', id: 1, slot });
    assert.equal(game.props.get('autocity:creation_ledger'), before, `slot ${slot}`);
    assert.equal(game.inventory[0].typeId, 'minecraft:iron_pickaxe');
    assert.equal(game.chest[0].amount, 5); assert.equal(game.chest[1].amount, 1);
    assert.equal(game.getXp(), 50); assert.equal(game.storedItems[0], undefined);
  });
}

test('本人以外や住民同意がない場合は最終選択を指定しても着手しない', () => {
  for (const other of [true, false]) {
    const game = createGame(); game.addResident('カイト'); game.send(request('着手の権限'));
    const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
    game.send({ action: 'quote', id: 1, quote: q }, null); game.send({ action: 'select_surrender', id: 1, slot: 0 });
    game.send({ action: 'agree', id: 1 }); game.send({ action: 'request_consent', id: 1 });
    if (other) for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
    game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
    const before = game.props.get('autocity:creation_ledger');
    const actor = other ? { typeId: 'minecraft:player', name: '他人', sendMessage() {} } : undefined;
    game.send({ action: 'start', id: 1, slot: 0 }, actor);
    assert.equal(game.props.get('autocity:creation_ledger'), before);
    assert.equal(game.inventory[0].typeId, 'minecraft:iron_pickaxe');
    assert.equal(game.chest[0].amount, 5); assert.equal(game.chest[1].amount, 1);
    assert.equal(game.getXp(), 50); assert.equal(game.storedItems[0], undefined);
  }
});

test('手放し後の着手保存に失敗した場合は持ち物と材料を復元する', () => {
  const game = createGame(); game.addResident('カイト'); game.send(request('設備'));
  const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: q }, null); game.send({ action: 'select_surrender', id: 1, slot: 0 }); game.send({ action: 'agree', id: 1 }); game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1 }; game.setSaveFailure('start'); game.send({ action: 'start', id: 1, slot: 0 });
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.status, '合意'); assert.equal(entry.surrendered, undefined); assert.equal(game.inventory[0].typeId, 'minecraft:iron_pickaxe'); assert.equal(game.chest[0].amount, 5); assert.equal(game.getXp(), 50);
});

test('対価と枠の両方に同じスキルを選んでも二つの手放しとして扱わない', () => {
  const skills = [1, 2, 3].map((id) => ({ id, kind: 'skill', status: '完成', requester: '旅人', owner: '旅人', skillActive: true }));
  const game = createGame(skills); game.addResident('カイト'); game.send({ ...request('新技能'), kind: 'skill' });
  const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 4, quote: q }, null); game.send({ action: 'select_surrender', id: 4, skillId: 1 }); game.send({ action: 'select_surrender', id: 4, purpose: 'skill_slot', skillId: 1 });
  game.send({ action: 'agree', id: 4 }); game.send({ action: 'request_consent', id: 4 }); for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#4:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1 }; game.send({ action: 'start', id: 4 });
  const entries = JSON.parse(game.props.get('autocity:creation_ledger')); assert.equal(entries[3].status, '合意'); assert.equal(entries[0].skillActive, true); assert.equal(game.chest[0].amount, 5);
});

test('第5規模の見積もりは89日を保存し目安と根拠を提示する', () => {
  const game = createGame(); game.send({ ...request('柱'), location: 'ハルノ' });
  const q = { ...quote, scale: 5, axes: [{ name: '影響', scale: 5 }], emeralds: 1, experience: 1, days: 89, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: q }, null);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].quote.days, 89);
  assert.ok(game.messages.some(message => message.includes('季節単位')));
  assert.ok(game.getSign().includes('影響'));
});

test('集落支持の撤回は本人と見積もりを照合し過半数喪失後に着手を阻止する', () => {
  const game = createGame(); const residents = {};
  for (const name of ['アオイ', 'テツヤ', 'シオリ', 'カイト', 'メグ', 'ソウタ', 'リツ', 'ダイチ']) residents[name] = game.addResident(name);
  game.send({ ...request('柱'), location: 'ハルノ' });
  const q = { ...quote, scale: 5, axes: [{ name: '影響', scale: 5 }], emeralds: 1, experience: 1, days: 90, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: q }, null); game.send({ action: 'agree', id: 1 }); game.send({ action: 'request_consent', id: 1 });
  for (const name of ['アオイ', 'テツヤ', 'シオリ', 'カイト', 'メグ', 'ソウタ']) for (let i = 0; i < 4; i++) game.tell(`${name} 集落同意#1:1`);
  game.setTick(12000); game.evening();
  const before = game.props.get('autocity:creation_ledger');
  game.send({ action: 'withdraw_consent', scope: 'settlement', id: 1, quoteRevision: 2 }, residents.アオイ);
  game.send({ action: 'withdraw_consent', scope: 'settlement', id: 1, quoteRevision: 1 }, residents.リツ);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.send({ action: 'withdraw_consent', scope: 'settlement', id: 1, quoteRevision: 1 }, residents.アオイ);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].settlementConsent.supporting.length, 5);
  game.send({ action: 'withdraw_consent', scope: 'settlement', id: 1, quoteRevision: 1 }, residents.テツヤ);
  game.setTick(36000); game.evening();
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.settlementConsent.supporting.length, 4);
  game.send({ action: 'start', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
  assert.equal(game.chest[0].amount, 5);
});

test('着手後に集落支持が過半数を失うと返却確認を経て受付に戻る', () => {
  const skill = { id: 1, kind: 'skill', status: '完成', owner: '旅人', requester: '旅人', skillActive: true, location: '森', purpose: '探索' };
  const game = createGame([skill]); const residents = {};
  for (const name of ['アオイ', 'テツヤ', 'シオリ', 'カイト', 'メグ', 'ソウタ', 'リツ', 'ダイチ']) residents[name] = game.addResident(name);
  game.send({ ...request('柱'), location: 'ハルノ' });
  const q = { ...quote, scale: 5, axes: [{ name: '影響', scale: 5 }], emeralds: 1, experience: 1, days: 90, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 2, quote: q }, null); game.send({ action: 'select_surrender', id: 2, skillId: 1 });
  game.send({ action: 'agree', id: 2 }); game.send({ action: 'request_consent', id: 2 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#2:1');
  for (const name of ['アオイ', 'テツヤ', 'シオリ', 'カイト', 'メグ']) for (let i = 0; i < 4; i++) game.tell(`${name} 集落同意#2:1`);
  game.setTick(12000); game.evening(); game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } }; game.send({ action: 'start', id: 2 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[1].status, '工事中');
  game.send({ action: 'withdraw_consent', scope: 'settlement', id: 2, quoteRevision: 1 }, residents.アオイ);
  game.send({ action: 'complete', id: 2, note: '完成', usedMaterials: completedUsage(game, 2) }, null);
  assert.ok(JSON.parse(game.props.get('autocity:creation_ledger'))[1].cancellationRequest);
  game.send({ action: 'confirm_cancel_usage', id: 2, note: '撤回', usedMaterials: [{ typeId: 'minecraft:stone', amount: 3 }], usedPayment: { emeralds: 1, experience: 1 } }, null);
  game.send({ action: 'refund_cancel_materials', id: 2 }); game.send({ action: 'refund_cancel_payment', id: 2 });
  game.send({ action: 'confirm_cancel_skills', id: 2, unusedSkillIds: [], usedSkillIds: [1] }, null);
  game.send({ action: 'refund_cancel_skills', id: 2 }); game.send({ action: 'finish_cancel', id: 2 });
  const entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[0].skillActive, true); assert.equal(entries[1].status, '受付');
  assert.equal(entries[1].consentWithdrawalHistory[0].consentWithdrawal.settlement, 'ハルノ');
  assert.equal(entries[1].consentWithdrawalHistory[0].materialRefund.materials[0].amount, 4);
  assert.equal(entries[1].consentWithdrawalHistory[0].paymentRefund.emeralds, 1);
  assert.deepEqual(entries[1].consentWithdrawalHistory[0].skillRefund.skillIds, [1]);
  assert.equal(game.getXp(), 50);
});

test('手放した品物の返却が未確認なら取消完了と受付復帰を拒否する', () => {
  for (const [withdraw, used, failMove] of [[false, false, false], [true, false, false], [true, true, false], [false, true, false], [false, false, true]]) {
    const game = createGame(); const resident = game.addResident('カイト');
    game.inventory[0].customData = '属性を保持';
    game.send(request('品物の取消'));
    const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
    game.send({ action: 'quote', id: 1, quote: q }, null);
    game.send({ action: 'select_surrender', id: 1, slot: 0 });
    game.send({ action: 'agree', id: 1 }); game.send({ action: 'request_consent', id: 1 });
    for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
    game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
    game.send({ action: 'start', id: 1, slot: 0 });
    let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
    assert.equal(entry.status, '工事中'); assert.equal(game.inventory[0], undefined);
    if (withdraw) game.send({ action: 'withdraw_consent', id: 1, quoteRevision: 1 }, resident);
    else game.send({ action: 'cancel', id: 1 });
    game.send({ action: 'confirm_cancel_usage', id: 1, note: '取消時点', usedMaterials: [{ typeId: 'minecraft:stone', amount: 0 }], usedPayment: { emeralds: 0, experience: 0 } }, null);
    game.send({ action: 'refund_cancel_materials', id: 1 });
    game.send({ action: 'refund_cancel_payment', id: 1 });
    game.send({ action: 'finish_cancel', id: 1 });
    entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
    assert.equal(entry.status, '工事中');
    assert.ok(entry.cancellationRequest);
    assert.equal(entry.cancellationRequest.materialRefund.status, '返却済み');
    assert.equal(entry.cancellationRequest.paymentRefund.status, '返却済み');
    assert.equal(entry.surrendered.typeId, 'minecraft:iron_pickaxe');
    assert.equal(game.storedItems[0].customData, '属性を保持');
    game.send({ action: 'confirm_cancel_item', id: 1, used }, null);
    const other = { typeId: 'minecraft:player', name: '他人', sendMessage() {} };
    game.send({ action: 'refund_cancel_item', id: 1 }, other);
    assert.equal(game.storedItems[0].customData, '属性を保持');
    game.failItemMove(failMove);
    game.send({ action: 'refund_cancel_item', id: 1 });
    entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
    if (failMove) {
      assert.equal(entry.cancellationRequest.itemRefund.status, '返却処理中');
      assert.equal(game.storedItems[0].customData, '属性を保持');
      game.failItemMove(false);
      game.send({ action: 'refund_cancel_item', id: 1 });
      game.send({ action: 'finish_cancel', id: 1 });
      assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '工事中');
      continue;
    }
    assert.equal(entry.cancellationRequest.itemRefund.status, used && !withdraw ? '使用済み' : '返却済み');
    assert.equal(game.storedItems[0], undefined);
    assert.equal(game.inventory.some((item) => item?.customData === '属性を保持'), !used || withdraw);
    const returned = game.inventory.filter((item) => item?.customData === '属性を保持').length;
    game.send({ action: 'refund_cancel_item', id: 1 });
    assert.equal(game.inventory.filter((item) => item?.customData === '属性を保持').length, returned);
    game.send({ action: 'finish_cancel', id: 1 });
    entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
    assert.equal(entry.status, withdraw ? '受付' : '取消');
  }
});

test('保管された本人の品はスクリプト再起動後も取消時に返却される', () => {
  const game = createGame();
  game.addResident('カイト');
  game.inventory[0].customData = '本人が選択した品';
  game.send(request('再起動後の取消'));
  const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: q }, null);
  game.send({ action: 'select_surrender', id: 1, slot: 0 });
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 1, slot: 0 });
  const entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[0].status, '工事中');
  const slot = entries[0].surrendered.storageSlot;
  assert.equal(game.inventory[0], undefined);
  assert.equal(game.storedItems[slot].customData, '本人が選択した品');

  const restarted = createGame(entries);
  restarted.storedItems[slot] = game.storedItems[slot];
  restarted.inventory[0] = undefined;
  restarted.send({ action: 'cancel', id: 1 });
  restarted.send({ action: 'confirm_cancel_usage', id: 1, note: '取消', usedMaterials: [{ typeId: 'minecraft:stone', amount: 0 }], usedPayment: { emeralds: 0, experience: 0 } }, null);
  restarted.send({ action: 'confirm_cancel_item', id: 1, used: false }, null);
  restarted.send({ action: 'refund_cancel_item', id: 1 });
  assert.equal(restarted.inventory[0].customData, '本人が選択した品');
  assert.equal(restarted.storedItems[slot], undefined);
  assert.equal(JSON.parse(restarted.props.get('autocity:creation_ledger'))[0].cancellationRequest.itemRefund.status, '返却済み');
  restarted.send({ action: 'refund_cancel_item', id: 1 });
  assert.equal(restarted.inventory.filter((item) => item?.customData === '本人が選択した品').length, 1);
});

test('保管品が台帳と異なる間は返却・使用済み処理・完成を行わない', () => {
  for (const operation of ['refund', 'used', 'complete']) {
    const game = createGame();
    game.addResident('カイト');
    game.send(request(`保管品 ${operation}`));
    const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
    game.send({ action: 'quote', id: 1, quote: q }, null);
    game.send({ action: 'select_surrender', id: 1, slot: 0 });
    game.send({ action: 'agree', id: 1 });
    game.send({ action: 'request_consent', id: 1 });
    for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
    game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
    game.send({ action: 'start', id: 1, slot: 0 });
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '工事中');
    if (operation !== 'complete') {
      game.send({ action: 'cancel', id: 1 });
      game.send({ action: 'confirm_cancel_usage', id: 1, note: '取消', usedMaterials: [{ typeId: 'minecraft:stone', amount: 0 }] }, null);
      game.send({ action: 'confirm_cancel_item', id: 1, used: operation === 'used' }, null);
    }
    const original = game.storedItems[0];
    const before = game.props.get('autocity:creation_ledger');
    game.setTick(7 * 24000);
    const action = operation === 'complete' ? 'complete' : 'refund_cancel_item';
    const input = { action, id: 1, note: '完成', usedMaterials: completedUsage(game, 1) };
    for (const replacement of [
      { typeId: 'minecraft:diamond', nameTag: original.nameTag, amount: 1 },
      { typeId: original.typeId, nameTag: '別の名前', amount: 1 },
      { typeId: original.typeId, nameTag: original.nameTag, amount: 2 },
    ]) {
      game.storedItems[0] = replacement;
      game.send(input, operation === 'complete' ? null : undefined);
      assert.equal(game.props.get('autocity:creation_ledger'), before);
      assert.deepEqual(game.storedItems[0], replacement);
      assert.equal(game.inventory[0], undefined);
    }
    game.storedItems[0] = original;
    game.send(input, operation === 'complete' ? null : undefined);
    const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
    assert.equal(operation === 'complete' ? entry.status : entry.cancellationRequest.itemRefund.status, operation === 'complete' ? '完成' : operation === 'used' ? '使用済み' : '返却済み');
  }
});

test('保管した品物は両入口の再セットアップ後も本人へ返却される', async () => {
  const game = createGame();
  game.runSetup();
  assert.equal(game.getStorageBlock(), 'barrel');
  game.addResident('カイト');
  game.inventory[0].customData = '再セットアップ後も保持';
  game.send(request('再セットアップ'));
  const q = { ...quote, scale: 4, axes: [{ name: '影響', scale: 4 }], emeralds: 1, experience: 1, days: 7, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: q }, null);
  game.send({ action: 'select_surrender', id: 1, slot: 0 });
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 1, slot: 0 });
  const before = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(before.status, '工事中');
  const slot = before.surrendered.storageSlot;
  assert.equal(game.storedItems[slot].customData, '再セットアップ後も保持');
  for (const setup of [() => game.runSetup(), () => game.setupEvent()]) {
    setup();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(game.getStorageBlock(), 'barrel');
    assert.equal(game.storedItems[slot].customData, '再セットアップ後も保持');
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].surrendered.storageSlot, slot);
  }
  game.send({ action: 'cancel', id: 1 });
  game.send({ action: 'confirm_cancel_usage', id: 1, note: '取消', usedMaterials: [{ typeId: 'minecraft:stone', amount: 0 }], usedPayment: { emeralds: 0, experience: 0 } }, null);
  game.send({ action: 'refund_cancel_materials', id: 1 });
  game.send({ action: 'refund_cancel_payment', id: 1 });
  game.send({ action: 'confirm_cancel_item', id: 1, used: false }, null);
  game.send({ action: 'refund_cancel_item', id: 1 });
  game.send({ action: 'finish_cancel', id: 1 });
  assert.equal(game.inventory.filter((item) => item?.customData === '再セットアップ後も保持').length, 1);
  assert.equal(game.storedItems[slot], undefined);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '取消');
});


test('具体的な場所: ハルノの第5規模は住民と集落の同意と納入後に着手し時間を経て完成する', () => {
  for (const kind of ['construction', 'skill']) {
    const game = createGame();
    for (const name of ['アオイ', 'テツヤ', 'シオリ', 'カイト', 'メグ', 'ソウタ', 'リツ', 'ダイチ']) game.addResident(name);
    game.send({ ...request('柱の設備'), location: '広場', kind });
    const q = { ...quote, scale: 5, settlement: 'ハルノ', axes: [{ name: '影響', scale: 5 }], emeralds: 1, experience: 1, days: 90, maintenance: '燃料', surrender: true, residents: ['カイト'] };
    game.send({ action: 'quote', id: 1, quote: q }, null);
    game.send({ action: 'select_surrender', id: 1, slot: 0 });
    game.send({ action: 'agree', id: 1 });
    game.send({ action: 'request_consent', id: 1 });
    for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:1');
    for (const name of ['アオイ', 'テツヤ', 'シオリ', 'カイト']) for (let i = 0; i < 4; i++) game.tell(`${name} 集落同意#1:1`);
    game.setTick(12000); game.evening();
    game.send({ action: 'start', id: 1, slot: 0 });
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
    assert.equal(game.chest[0].amount, 5);
    assert.equal(game.getXp(), 50);
    assert.equal(game.inventory[0].typeId, 'minecraft:iron_pickaxe');
    for (let i = 0; i < 4; i++) game.tell('メグ 集落同意#1:1');
    game.setTick(36000); game.evening();
    let entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
    assert.equal(entry.location, '広場');
    assert.equal(entry.quote.settlement, 'ハルノ');
    assert.equal(entry.settlementConsent.settlement, 'ハルノ');
    assert.equal(entry.settlementConsent.supporting.length, 5);
    game.send({ action: 'start', id: 1, slot: 0 });
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
    assert.equal(game.chest[0].amount, 5);
    assert.equal(game.getXp(), 50);
    assert.equal(game.inventory[0].typeId, 'minecraft:iron_pickaxe');
    game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
    game.send({ action: 'start', id: 1, slot: 0 });
    entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
    assert.equal(entry.status, '工事中');
    assert.equal(game.chest[0].amount, 1);
    assert.equal(game.getXp(), 49);
    assert.equal(game.inventory[0], undefined);
    game.setTick(36000 + 89 * 24000); game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
    assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '工事中');
    game.setTick(36000 + 90 * 24000); game.send({ action: 'complete', id: 1, note: '完成', usedMaterials: completedUsage(game, 1) }, null);
    entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
    assert.equal(entry.status, '完成');
    assert.equal(entry.location, '広場');
    assert.equal(entry.settlementConsent.quoteRevision, 1);
    game.send({ action: 'view', id: 1 });
    assert.ok(game.messages.at(-1).includes('settlementConsent'));
  }
});

test('具体的な場所: 第5規模の再見積もりでは前の集落同意を使えない', () => {
  const game = createGame();
  for (const name of ['アオイ', 'テツヤ', 'シオリ', 'カイト', 'メグ', 'ソウタ', 'リツ', 'ダイチ']) game.addResident(name);
  game.send({ ...request('柱の設備'), location: '広場' });
  const q = { ...quote, scale: 5, settlement: 'ハルノ', axes: [{ name: '影響', scale: 5 }], emeralds: 1, experience: 1, days: 90, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: q }, null);
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'request_consent', id: 1 });
  for (const name of ['アオイ', 'テツヤ', 'シオリ', 'カイト', 'メグ']) for (let i = 0; i < 4; i++) game.tell(`${name} 集落同意#1:1`);
  game.setTick(12000); game.evening();
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].settlementConsent.quoteRevision, 1);
  game.send({ action: 'quote', id: 1, quote: q }, null);
  game.send({ action: 'select_surrender', id: 1, slot: 0 });
  game.send({ action: 'agree', id: 1 });
  game.send({ action: 'request_consent', id: 1 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#1:2');
  game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } };
  game.send({ action: 'start', id: 1, slot: 0 });
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.quoteRevision, 2);
  assert.equal(entry.status, '合意');
  assert.equal(game.chest[0].amount, 5);
  assert.equal(game.getXp(), 50);
  assert.equal(game.inventory[0].typeId, 'minecraft:iron_pickaxe');
});

test('具体的な場所: 集落支持の撤回は本人と見積もりを照合し過半数喪失後に着手を阻止する', () => {
  const game = createGame(); const residents = {};
  for (const name of ['アオイ', 'テツヤ', 'シオリ', 'カイト', 'メグ', 'ソウタ', 'リツ', 'ダイチ']) residents[name] = game.addResident(name);
  game.send({ ...request('柱'), location: '広場' });
  const q = { ...quote, scale: 5, settlement: 'ハルノ', axes: [{ name: '影響', scale: 5 }], emeralds: 1, experience: 1, days: 90, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 1, quote: q }, null); game.send({ action: 'agree', id: 1 }); game.send({ action: 'request_consent', id: 1 });
  for (const name of ['アオイ', 'テツヤ', 'シオリ', 'カイト', 'メグ', 'ソウタ']) for (let i = 0; i < 4; i++) game.tell(`${name} 集落同意#1:1`);
  game.setTick(12000); game.evening();
  const before = game.props.get('autocity:creation_ledger');
  game.send({ action: 'withdraw_consent', scope: 'settlement', id: 1, quoteRevision: 2 }, residents.アオイ);
  game.send({ action: 'withdraw_consent', scope: 'settlement', id: 1, quoteRevision: 1 }, residents.リツ);
  assert.equal(game.props.get('autocity:creation_ledger'), before);
  game.send({ action: 'withdraw_consent', scope: 'settlement', id: 1, quoteRevision: 1 }, residents.アオイ);
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].settlementConsent.supporting.length, 5);
  game.send({ action: 'withdraw_consent', scope: 'settlement', id: 1, quoteRevision: 1 }, residents.テツヤ);
  game.setTick(36000); game.evening();
  const entry = JSON.parse(game.props.get('autocity:creation_ledger'))[0];
  assert.equal(entry.settlementConsent.supporting.length, 4);
  game.send({ action: 'start', id: 1 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[0].status, '合意');
  assert.equal(game.chest[0].amount, 5);
});

test('具体的な場所: 着手後に集落支持が過半数を失うと返却確認を経て受付に戻る', () => {
  const skill = { id: 1, kind: 'skill', status: '完成', owner: '旅人', requester: '旅人', skillActive: true, location: '森', purpose: '探索' };
  const game = createGame([skill]); const residents = {};
  for (const name of ['アオイ', 'テツヤ', 'シオリ', 'カイト', 'メグ', 'ソウタ', 'リツ', 'ダイチ']) residents[name] = game.addResident(name);
  game.send({ ...request('柱'), location: '広場' });
  const q = { ...quote, scale: 5, settlement: 'ハルノ', axes: [{ name: '影響', scale: 5 }], emeralds: 1, experience: 1, days: 90, maintenance: '燃料', surrender: true, residents: ['カイト'] };
  game.send({ action: 'quote', id: 2, quote: q }, null); game.send({ action: 'select_surrender', id: 2, skillId: 1 });
  game.send({ action: 'agree', id: 2 }); game.send({ action: 'request_consent', id: 2 });
  for (let i = 0; i < 4; i++) game.tell('カイト 創造同意#2:1');
  for (const name of ['アオイ', 'テツヤ', 'シオリ', 'カイト', 'メグ']) for (let i = 0; i < 4; i++) game.tell(`${name} 集落同意#2:1`);
  game.setTick(12000); game.evening(); game.chest[1] = { typeId: 'minecraft:emerald', amount: 1, clone() { return { ...this }; } }; game.send({ action: 'start', id: 2 });
  assert.equal(JSON.parse(game.props.get('autocity:creation_ledger'))[1].status, '工事中');
  game.send({ action: 'withdraw_consent', scope: 'settlement', id: 2, quoteRevision: 1 }, residents.アオイ);
  game.send({ action: 'complete', id: 2, note: '完成', usedMaterials: completedUsage(game, 2) }, null);
  assert.ok(JSON.parse(game.props.get('autocity:creation_ledger'))[1].cancellationRequest);
  game.send({ action: 'confirm_cancel_usage', id: 2, note: '撤回', usedMaterials: [{ typeId: 'minecraft:stone', amount: 0 }], usedPayment: { emeralds: 0, experience: 0 } }, null);
  game.send({ action: 'refund_cancel_materials', id: 2 }); game.send({ action: 'refund_cancel_payment', id: 2 });
  game.send({ action: 'confirm_cancel_skills', id: 2, unusedSkillIds: [1] }, null);
  game.send({ action: 'refund_cancel_skills', id: 2 }); game.send({ action: 'finish_cancel', id: 2 });
  const entries = JSON.parse(game.props.get('autocity:creation_ledger'));
  assert.equal(entries[0].skillActive, true); assert.equal(entries[1].status, '受付');
  assert.equal(entries[1].consentWithdrawalHistory[0].consentWithdrawal.settlement, 'ハルノ');
  assert.equal(game.getXp(), 50);
});
