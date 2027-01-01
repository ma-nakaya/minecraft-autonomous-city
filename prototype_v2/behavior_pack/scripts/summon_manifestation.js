// Persistent per-contract manifestation identity. Legacy untagged entities are allowed
// only until the next successful generation reservation; stale unloaded entities then
// cannot become the current actor just because their chunk is loaded again.
export const MANIFEST_PREFIX='lanternmap:summon.manifest.v1.';
export const manifestKey=id=>MANIFEST_PREFIX+id;
export function manifestGeneration(world,id){try{const x=world.getDynamicProperty(manifestKey(id));if(x===undefined)return null;return Number.isSafeInteger(x)&&x>0?x:undefined}catch{return undefined}}
export function entityGeneration(e){try{const tags=e.getTags().filter(t=>t.startsWith('bondgen:'));if(!tags.length)return null;if(tags.length!==1||!/^bondgen:[1-9]\d*$/.test(tags[0]))return undefined;const n=Number(tags[0].slice(8));return Number.isSafeInteger(n)?n:undefined}catch{return undefined}}
export function matchesManifest(world,e,id){const want=manifestGeneration(world,id),actual=entityGeneration(e);return want!==undefined&&actual!==undefined&&want===actual}
export function reserveManifest(world,id,n){if(!Number.isSafeInteger(n)||n<=0)return false;const prev=manifestGeneration(world,id);if(prev===undefined||prev!==null&&n<=prev)return false;try{world.setDynamicProperty(manifestKey(id),n);return manifestGeneration(world,id)===n}catch{return false}}
// Use and attack swing both toggle, but only an actual matching manifestation can be recalled.
export function whistleIntent({active,loaded,distance,mode,hasCreatures}){if(!hasCreatures)return 'capture';if(!active||loaded===0)return 'summon';if(loaded!==1)return 'uncertain';if(!Number.isFinite(distance))return 'uncertain';return 'recall'}
