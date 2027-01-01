import {groundDiscoveryMarks} from './ground_map_landmarks.js';
import {groundTileReady} from './ground_tile.js';
import {PIN_KINDS,PIN_LIMIT,pinKey,readPins,addPin,removePin} from './map_pin_rules.js';
import {world,system,ItemStack} from '@minecraft/server';
import {ActionFormData} from '@minecraft/server-ui';
import {groundMode} from './ocean.js';
import {mapGroundCells} from './exploration.js';
import {typeAt} from './navigation.js';
import {readStory,STORY_KEY,MARKERS} from './story_chapter.js';
import {sendReadable,ReadableForm} from './display_ja.js';
import {principal} from './exploration_rules.js';
import {MAP_ITEM,LAYERS,SIZES,mapKey,mapLayer,mapCell,readMap,addMap,mapGrid,mapMove,mapGrant} from './traveler_map_rules.js';
const N='lanternmap:',INIT=N+'initialized_v2',labels={sky:'天空',ground:'地上',under:'地下'},air=new Set(['minecraft:air','minecraft:cave_air','minecraft:void_air']),tracked=new Map(),faults=new Set(),requests=new Map();
const eligible=p=>world.getDynamicProperty(INIT)===true&&['overworld','minecraft:overworld'].includes(p.dimension.id)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase());
const loc=p=>mapLayer(p.location,groundMode(p));
const solidFloor=p=>{const q=p.location,d=p.dimension,feet=typeAt(d,q),floor=typeAt(d,{...q,y:q.y-1});return feet!==null&&floor!==null&&(!air.has(floor)||feet==='minecraft:water'||feet==='minecraft:flowing_water')};
const read=k=>world.getDynamicProperty(k);
function record(p){
 if(!eligible(p)||!solidFloor(p)){tracked.delete(p.id);return}
 const layer=loc(p),cell=mapCell(p.location,layer);if(!layer||!cell||layer==='ground'){tracked.delete(p.id);return}
 const k=mapKey(p.name,layer),last=tracked.get(p.id);tracked.set(p.id,k+':'+cell);if(!k||last!==k+':'+cell)return;
 const old=read(k),s=readMap(old,p.name,layer),next=addMap(old,p.name,layer,cell);if(!next){if(!faults.has(k)){faults.add(k);console.warn('[lanternmap] traveler map record quarantined')}return}
 if(s.cells.includes(cell))return;
 const value=JSON.stringify(next);world.setDynamicProperty(k,value);if(read(k)!==value){if(!faults.has(k)){faults.add(k);console.warn('[lanternmap] traveler map save uncertain')}return}faults.delete(k)
}
function grant(p){if(!eligible(p))return 'unavailable';const result=mapGrant(p,id=>new ItemStack(id,1));if(result==='granted')sendReadable(p,'旅の地図を手に入れた。地図を持って開こう。');return result}
function marks(p,layer,cells){
 if(layer==='ground')return groundDiscoveryMarks(p.name,cells,groundTileReady,read);
 if(layer!=='sky')return [];
 try{const s=readStory(read(STORY_KEY)).players.find(x=>x.principal===principal(p.name));return MARKERS.filter(m=>s?.observed.includes(m.id)).map(m=>({cell:mapCell(m.anchor,layer),name:m.title})).filter(m=>cells.includes(m.cell))}catch{return []}
}
const pinLabels={explore:'気になる場所',danger:'危険',return:'また行く'};
export function placeTravelerPin(p,kind,expectedLayer,expectedCell){try{if(!eligible(p)||!solidFloor(p)||loc(p)!==expectedLayer||mapCell(p.location,expectedLayer)!==expectedCell)return false;const s=travelerMapSnapshot(p,expectedLayer);if(s.error||!s.cells.includes(expectedCell))return false;const k=pinKey(p.name,expectedLayer),raw=read(k),next=addPin(raw,p.name,expectedLayer,p.location,s.cells,kind);if(!next)return false;const data=JSON.stringify(next);world.setDynamicProperty(k,data);return read(k)===data}catch{return false}}
export function removeTravelerPin(p,layer,pin){try{if(!eligible(p)||!LAYERS.includes(layer))return false;const k=pinKey(p.name,layer),next=removePin(read(k),p.name,layer,pin);if(!next)return false;const data=JSON.stringify(next);world.setDynamicProperty(k,data);return read(k)===data}catch{return false}}
export function travelerMapSnapshot(p,layer=loc(p),center=null){
 const currentLayer=loc(p);if(!LAYERS.includes(layer))layer='sky';
 let cells,last;if(layer==='ground'){cells=mapGroundCells(p);last=cells?.at(-1)}else{const s=readMap(read(mapKey(p.name,layer)),p.name,layer);cells=s?.cells;last=s?.last}
 const current=layer===currentLayer&&solidFloor(p)?mapCell(p.location,layer):null;
 const actualCenter=center??current??last??null;
 if(!cells)return {layer,current,center:actualCenter,error:true,pinError:true};const ms=marks(p,layer,cells),ps=readPins(read(pinKey(p.name,layer)),p.name,layer);
 return {layer,current,center:actualCenter,cells,marks:ms,pins:ps?.pins.filter(x=>cells.includes(x.cell))??[],pinError:!ps,grid:actualCenter?mapGrid({cells,current,center:actualCenter,marks:ms,pins:ps?.pins??[]}):null}
}
let metric={requests:0,forms:0};
export function travelerMapMetrics(){return {...metric}}
export function installTravelerMap({openForms,blocked=()=>false,minimap=null}){
 async function open(p,layer,center){const key='player:'+p.name;let acquired=false;try{
  let s=travelerMapSnapshot(p,layer,center);if(!eligible(p)||blocked(p)||openForms.has(key))return false;openForms.add(key);acquired=true;
  while(eligible(p)&&!blocked(p)){
   const form=new ReadableForm(ActionFormData).title('旅の地図｜'+labels[s.layer]);
   const counted=s.cells?.length??0,visible=s.marks?.filter(m=>{if(!s.center)return false;const [a,b]=s.center.split(',').map(Number),[x,z]=m.cell.split(',').map(Number);return Math.abs(x-a)<=4&&Math.abs(z-b)<=4})??[];
   const body=s.error?'記録を確認できません。':!s.grid?'この層はまだ未探索。':'北↑　1マス '+SIZES[s.layer]+'m\n'+s.grid+'\n§e● 現在地 §a■ 探索済 §b◆ 発見 §8□ 未探索§r\n記録 '+counted+'マス'+(visible.length?'\n発見：'+visible.map(m=>m.name).join('、'):'');
   form.body(body+'\n§d★§r 自分の目印 '+(s.pinError?'記録を確認できません':(s.pins?.length??0)+'/'+PIN_LIMIT));const ops=LAYERS.map(l=>({label:labels[l],l}));if(s.center){ops.push({label:'北へ',dx:0,dz:-8},{label:'南へ',dx:0,dz:8},{label:'西へ',dx:-8,dz:0},{label:'東へ',dx:8,dz:0})}ops.push({label:'現在地へ',here:true});if(s.current&&s.cells?.includes(s.current)&&!s.pinError&&(s.pins.length<PIN_LIMIT||s.pins.some(p=>p.cell===s.current)))ops.push({label:'現在地に目印',pin:true});if(s.pins?.length)ops.push({label:'目印一覧',list:true});if(minimap)ops.push({label:'ミニマップ（試験） '+(minimap.enabled(p)?'ON → OFF':'OFF → ON'),mini:true});ops.push({label:'閉じる'});for(const o of ops)form.button(o.label);
   metric.forms++;const result=await form.show(p);if(result.canceled||!ops[result.selection])break;const op=ops[result.selection];if(op.l)s=travelerMapSnapshot(p,op.l);else if(op.here)s=travelerMapSnapshot(p);else if(op.dx!==undefined)s=travelerMapSnapshot(p,s.layer,mapMove(s.center,op.dx,op.dz));else if(op.mini){const on=!minimap.enabled(p);if(minimap.set(p,on)){sendReadable(p,on?'右上のミニマップを試験表示します。表示がおかしい場合は旅の地図からOFFにできます。':'ミニマップをOFFにしました。');break}sendReadable(p,'設定を保存できませんでした。')}else if(op.pin){
    const f=new ReadableForm(ActionFormData).title('現在地に目印').body('このマスに1つだけ置けます。種類を選んでね。');for(const k of PIN_KINDS)f.button(pinLabels[k]);f.button('戻る');const v=await f.show(p);if(!v.canceled&&PIN_KINDS[v.selection]&&!blocked(p)){if(!placeTravelerPin(p,PIN_KINDS[v.selection],s.layer,s.current))sendReadable(p,'目印を保存できません。実際に歩いた場所で、止まって登録してね。');else sendReadable(p,'目印を記録した。')}s=travelerMapSnapshot(p,s.layer,s.center)
   }else if(op.list){const f=new ReadableForm(ActionFormData).title('自分の目印').body('目印を選ぶと地図に表示・削除できます。');for(const pin of s.pins)f.button(pinLabels[pin.kind]+' X'+pin.x+' Z'+pin.z);f.button('戻る');const v=await f.show(p),pin=!v.canceled?s.pins[v.selection]:null;if(pin&&!blocked(p)){const g=new ReadableForm(ActionFormData).title(pinLabels[pin.kind]).body('X'+pin.x+' Y'+pin.y+' Z'+pin.z).button('地図に表示').button('この目印を消す').button('戻る');const h=await g.show(p);if(!h.canceled&&!blocked(p)){if(h.selection===0)s=travelerMapSnapshot(p,s.layer,pin.cell);else if(h.selection===1){if(!removeTravelerPin(p,s.layer,pin))sendReadable(p,'目印を消せませんでした。');s=travelerMapSnapshot(p,s.layer,s.center)}}}
   }else break;
  }return true;
 }catch{return false}finally{if(acquired)openForms.delete(key)}}
 function request(p){try{if(!eligible(p)||blocked(p))return false;const k='player:'+p.name,now=system.currentTick;if(openForms.has(k)||(requests.get(k)??-1)>now)return false;requests.set(k,now+10);metric.requests++;system.run(()=>open(p));return true}catch{return false}}
 system.beforeEvents.startup.subscribe(e=>e.itemComponentRegistry.registerCustomComponent(N+'open_traveler_map',{onUse:e=>request(e.source),onUseOn:e=>request(e.source)}));
 world.afterEvents.itemUse.subscribe(e=>{if(e.itemStack?.typeId===MAP_ITEM)request(e.source)});
 world.afterEvents.playerSpawn.subscribe(e=>system.runTimeout(()=>{try{grant(e.player)}catch{}},80));
 system.runInterval(()=>{const ps=world.getAllPlayers(),active=new Set(ps.map(p=>p.id)),keys=new Set(ps.map(p=>'player:'+p.name));for(const p of ps)try{record(p)}catch{}for(const id of tracked.keys())if(!active.has(id))tracked.delete(id);for(const k of requests.keys())if(!keys.has(k)||requests.get(k)<system.currentTick)requests.delete(k)},40);
 system.runInterval(()=>{for(const p of world.getAllPlayers())try{grant(p)}catch{}},200);
 return {request,grant,snapshot:travelerMapSnapshot};
}
