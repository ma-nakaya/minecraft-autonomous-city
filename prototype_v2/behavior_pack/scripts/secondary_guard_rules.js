import {exactRecord} from './exact_site_rules.js';
const key=q=>q.slice(0,3).join(',');
/** An authored original guard may be superseded only by an explicit, fully
 * verified second construction record with its exact current replacement. */
export function secondaryGuard(plan,raw,oldPlan,q,actual){
 const override=plan.verifiedOldAir.find(x=>x.oldPlan===oldPlan&&key(x.row)===key(q)&&x.row[3]===q[3]);
 if(!override)return actual===q[3];
 const record=exactRecord(raw,plan);
 if(record===null)return actual===q[3];
 if(record?.phase!=='complete')return false;
 const edit=plan.edits.find(e=>key(e)===key(q)&&e[3]===q[3]);
 return !!edit&&actual===edit[4];
}
