export const valleyPredator=s=>s?.species==='rekkyu'&&['r1','r2','r5'].includes(s.id);
export const VALLEY_RISK=Object.freeze({
 boundary:Object.freeze({level:1,name:'boundary',acquire:8,retain:12,hear:2.5,memory:3500,speed:.32,windup:820,grace:850,cooldown:2200,damage:2}),
 fringe:Object.freeze({level:2,name:'fringe',acquire:11,retain:16,hear:3.5,memory:6000,speed:.42,windup:670,grace:700,cooldown:1900,damage:3}),
 outer:Object.freeze({level:3,name:'outer',acquire:15,retain:20,hear:4.5,memory:7800,speed:.51,windup:580,grace:580,cooldown:1700,damage:4})
});
