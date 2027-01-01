import {ItemStack} from '@minecraft/server';
export const tradeOwner=p=>String(p.name).normalize('NFC').toLowerCase();
export function tradeInventory(p){return p.getComponent('minecraft:inventory')?.container}
export function inventorySignature(inv,i){const item=inv.getItem(i);return item?{type:item.typeId,amount:item.amount}:null}
export function writeInventorySlot(inv,c){
 const current=inv.getItem(c.slot);
 if(c.item===null)inv.setItem(c.slot,undefined);
 else if(current?.typeId===c.item.type){current.amount=c.item.amount;inv.setItem(c.slot,current)}
 else inv.setItem(c.slot,new ItemStack(c.item.type,c.item.amount))
 const value=inventorySignature(inv,c.slot);return c.item===null?value===null:value?.type===c.item.type&&value.amount===c.item.amount
}
