/** Small reusable exact-change installer for authored site revisions.
 * Never installs from an unreadable or conflicting ledger; callers validate local occupancy and extra conditions.
 */
export function exactRecord(raw,plan){
 if(raw===undefined)return null;
 try{const s=JSON.parse(raw);return s?.v===1&&s.digest===plan.digest&&['installing','complete'].includes(s.phase)&&Number.isInteger(s.cursor)&&s.cursor>=0&&s.cursor<=plan.edits.length&&(s.phase!=='complete'||s.cursor===plan.edits.length)?s:undefined}catch{return undefined}
}
export const startExact=plan=>({v:1,digest:plan.digest,phase:'installing',cursor:0});
export function allowedBefore(s,i,row,t){
 const before=row[3],after=row[4];
 return !s?t===before:i<s.cursor?t===after:i===s.cursor?t===before||t===after:t===before;
}
