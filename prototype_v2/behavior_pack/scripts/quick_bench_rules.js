const N='lanternmap:';
export const BENCH_RECIPES=Object.freeze({
 beam:Object.freeze({input:N+'material_wood',cost:4,output:N+'beam',label:'建材',icon:'textures/blocks/beam'}),
 branch:Object.freeze({input:N+'material_wood',cost:3,output:N+'branch_staff',label:'枝の杖',icon:'textures/items/branch_staff'}),
 whistle:Object.freeze({input:N+'beam',cost:2,output:N+'binding_whistle',label:'結び笛',icon:'textures/items/binding_whistle'}),
 guard:Object.freeze({input:N+'beam',cost:3,output:N+'guard_staff',label:'まもりの杖',icon:'textures/items/guard_staff'}),
 coat:Object.freeze({input:N+'material_resin',cost:3,ingredients:Object.freeze({[N+'material_resin']:3,[N+'material_wood']:4,[N+'beam']:1}),output:N+'roadguard_coat',label:'道守りのコート',icon:'textures/items/roadguard_coat'}),
 bow:Object.freeze({input:N+'material_resin',cost:3,ingredients:Object.freeze({[N+'material_resin']:3,[N+'material_wood']:3}),output:'minecraft:bow',label:'弓',icon:'textures/items/bow_standby'}),
 arrows:Object.freeze({input:N+'material_crystal',cost:1,ingredients:Object.freeze({[N+'material_crystal']:1,[N+'material_wood']:1}),output:'minecraft:arrow',outputCount:4,label:'矢',icon:'textures/items/arrow'})
});
export const quickRecipes=t=>Object.keys(BENCH_RECIPES).filter(k=>BENCH_RECIPES[k].input===t);
export const quickRecipe=k=>Object.hasOwn(BENCH_RECIPES,k)?BENCH_RECIPES[k]:null;
export const recipeIngredients=r=>r?.ingredients??(r?{[r.input]:r.cost}:{});
export const recipeOutputCount=r=>r?.outputCount??1;
const same=(a,b)=>a===null?b===null:!!b&&a.type===b.type&&a.amount===b.amount;
const count=s=>s===null?0:s.amount;
const validItem=s=>s===null||s&&typeof s.type==='string'&&Number.isSafeInteger(s.amount)&&s.amount>0&&s.amount<=64;
export function benchPlan(items,recipe,selected){
 const r=quickRecipe(recipe);if(!r||!Array.isArray(items)||items.length<1||items.length>64||!items.every(validItem))return null;
 const order=items.map((_,i)=>i);if(Number.isInteger(selected)&&selected>=0&&selected<items.length)order.splice(order.indexOf(selected),1),order.unshift(selected);
 const edits=[];
 for(const [type,cost] of Object.entries(recipeIngredients(r))){
  let need=cost;
  for(const slot of order){const v=items[slot];if(v?.type!==type)continue;const amount=Math.min(need,v.amount),after=v.amount===amount?null:{type:v.type,amount:v.amount-amount};edits.push({slot,before:v,after});need-=amount;if(!need)break}
  if(need)return null;
 }
 const quantity=recipeOutputCount(r),stack=quantity>1?items.findIndex(v=>v?.type===r.output&&v.amount+quantity<=64):-1;
 const empty=items.findIndex(v=>v===null),consumed=edits.find(e=>e.after===null),output={type:r.output,amount:quantity};
 if(stack>=0)edits.push({slot:stack,before:items[stack],after:{type:r.output,amount:items[stack].amount+quantity}});
 else if(empty>=0)edits.push({slot:empty,before:null,after:output});
 else if(consumed){consumed.after=output;edits.splice(edits.indexOf(consumed),1);edits.push(consumed)}else return null;
 return {v:1,recipe,edits};
}
export function validBenchPlan(p){
 const r=quickRecipe(p?.recipe);if(!r||p.v!==1||!Array.isArray(p.edits)||p.edits.length<1||p.edits.length>64)return false;
 const required=recipeIngredients(r),used=Object.fromEntries(Object.keys(required).map(type=>[type,0]));let out=0;const seen=new Set();
 for(const e of p.edits){if(!Number.isInteger(e.slot)||e.slot<0||e.slot>63||seen.has(e.slot)||!validItem(e.before)||!validItem(e.after)||same(e.before,e.after))return false;seen.add(e.slot);
  if(e.before?.type===r.output){if(recipeOutputCount(r)<=1||e!==p.edits.at(-1)||e.after?.type!==r.output||e.after.amount-e.before.amount!==recipeOutputCount(r))return false;out+=e.after.amount-e.before.amount;continue}
  if(e.before&&!Object.hasOwn(required,e.before.type))return false;
  if(e.after&&e.after.type!==r.output&&(!Object.hasOwn(required,e.after.type)||e.before?.type!==e.after.type||e.after.amount>=e.before.amount))return false;
  if(e.before)used[e.before.type]+=count(e.before);
  if(e.after?.type===r.output)out+=count(e.after);else if(e.after)used[e.after.type]-=count(e.after);
 }
 return Object.entries(required).every(([type,cost])=>used[type]===cost)&&out===recipeOutputCount(r)&&p.edits.at(-1).after?.type===r.output;
}
export function readBenchPending(raw,who){if(raw===undefined)return null;try{const p=JSON.parse(raw);if(p?.who!==who||!validBenchPlan(p))return undefined;return p}catch{return undefined}}
export function applyBenchPlan(plan,read,write){
 if(!validBenchPlan(plan)||!plan.edits.every(e=>same(read(e.slot),e.before)||same(read(e.slot),e.after)))return 'conflict';
 for(const e of plan.edits){const current=read(e.slot);if(same(current,e.after))continue;if(!same(current,e.before)||!write({slot:e.slot,item:e.after})||!same(read(e.slot),e.after))return 'pending'}
 return plan.edits.every(e=>same(read(e.slot),e.after))?'done':'pending';
}
