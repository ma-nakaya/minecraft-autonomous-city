/** Never derive a death from missing entities. This is used only for an actual
 * native death event or a successful hit with observed zero health. */
export function resolveCompanionDeath(eid,tagged,live,cached,now){
 const id=tagged??cached?.id;if(!id||typeof eid!=='string')return null;
 const actual=live?.entityId===eid?live:cached&&cached.id===id&&cached.entityId===eid&&cached.expires>=now?cached:null;
 return actual?{id,actual}:null;
}
