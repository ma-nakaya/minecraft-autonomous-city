export const BAG_STYLE_PREF='lanternmap:memoria_bag_style.v1';
export const BAG_ICONS_UI=Object.freeze(Object.fromEntries(['combat','food','material','quest','other','equipment','settings','close'].map(k=>[k,'textures/ui/memoria/bag/'+k])));
export const bagRich=p=>{try{return p.getDynamicProperty(BAG_STYLE_PREF)===true}catch{return false}};
export const setBagRich=(p,on)=>{try{if(typeof on!=='boolean')return false;p.setDynamicProperty(BAG_STYLE_PREF,on);return p.getDynamicProperty(BAG_STYLE_PREF)===on}catch{return false}};
export const bagHeading=(title,rich)=>rich&&['旅のバッグ','装備'].includes(title)?title+' [M]':title;
export const bagCategoryLabel=(label,count)=>label+'  '+(count?count:'（なし）');
// Exact native equipment types. No arbitrary item ids that merely contain a
// word like "boots", and no offhand/mainhand aliases that can dupe a held item.
export function armorKind(id){
 if(id==='lanternmap:valley_boots')return 'Feet';
 if(id==='lanternmap:tide_hood')return 'Head';
 if(id==='lanternmap:roadguard_coat')return 'Chest';
 if(id==='lanternmap:watcher_leggings')return 'Legs';
 if(id==='minecraft:elytra')return 'Chest';
 if(typeof id!=='string')return null;
 const m=/^minecraft:(leather|chainmail|iron|golden|diamond|netherite|copper)_(helmet|chestplate|leggings|boots)$/.exec(id);
 if(m)return {helmet:'Head',chestplate:'Chest',leggings:'Legs',boots:'Feet'}[m[2]];
 return id==='minecraft:turtle_helmet'?'Head':null;
}
export function gearCandidates(rows,kind){
 if(!['Head','Chest','Legs','Feet'].includes(kind))return [];
 return rows.filter(r=>r.item?.amount===1&&armorKind(r.item.typeId)===kind&&!['slot','inventory'].includes(r.item.lockMode));
}
