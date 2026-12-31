# -*- coding: utf-8 -*-
"""Original chamber-orchestral score. No samples or existing tunes.
All note patterns and rhythms below were composed for Lantern Map."""
import math, json, wave
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
SR=22050
OUT=ROOT/'resource_pack/sounds/music'
OUT.mkdir(parents=True,exist_ok=True)
# (key, tempo, meter, chord degrees, phrases, lead, accompanying instrument)
# independent melodies in scale degrees, not transcribed music.
# Four bars per phrase, four phrases form an arc. Two orchestrations per scene.
MAJ=[0,2,4,5,7,9,11]; MIN=[0,2,3,5,7,8,10]
SCORES={
 'town': (62,84,3,MAJ,[0,4,5,3,0,1,3,4,5,2,3,0,1,4,0,0],
 [[(0,1),(2,.5),(4,1.5)],[(6,.75),(5,.75),(2,1.5)],[(3,1),(7,1),(6,1)],[(4,2),(2,1)],
 [(2,.75),(1,.75),(0,1.5)],[(1,1),(3,1),(5,1)],[(4,1.25),(6,.75),(7,1)],[(8,1),(6,.5),(4,1.5)],
 [(5,1.5),(7,.5),(9,1)],[(8,1),(6,1),(4,1)],[(3,.5),(5,.5),(7,2)],[(6,1),(5,1),(2,1)],
 [(1,1),(4,.5),(3,1.5)],[(6,1),(4,1),(1,1)],[(2,1.5),(0,1.5)],[(0,3)]],
 'flute','harp'),
 'field':(65,108,4,MAJ,[0,3,5,4,0,2,3,4,5,3,0,4,1,3,4,0],
 [[(0,.5),(2,1),(5,.5),(4,2)],[(3,1),(5,.5),(7,.5),(9,2)],[(8,1.5),(6,.5),(5,1),(2,1)],[(4,2),(6,1),(4,1)],
 [(7,1),(9,.5),(8,.5),(5,2)],[(4,.5),(6,.5),(8,1),(9,2)],[(10,1),(7,1),(5,1),(3,1)],[(6,1.5),(4,.5),(1,2)],
 [(5,.5),(7,.5),(9,2),(8,1)],[(7,1),(5,.5),(3,.5),(4,2)],[(2,2),(4,1),(7,1)],[(6,1),(5,1),(4,2)],
 [(1,1),(3,.5),(5,.5),(8,2)],[(7,1.5),(5,.5),(3,2)],[(4,1),(6,1),(8,1),(6,1)],[(7,2),(0,2)]],
 'horn','strings'),
 'harbor':(60,102,3,MAJ,[0,2,3,4,0,5,1,4,3,0,5,2,1,4,0,0],
 [[(2,.5),(4,.5),(3,1),(0,1)],[(2,1),(6,.5),(5,.5),(4,1)],[(3,.75),(7,.25),(6,1),(5,1)],[(4,1),(1,1),(6,1)],
 [(7,.5),(4,.5),(2,1),(0,1)],[(5,1),(7,.5),(9,.5),(8,1)],[(6,1),(3,.5),(1,.5),(3,1)],[(4,1.5),(6,1.5)],
 [(7,1),(9,1),(10,1)],[(9,.5),(7,.5),(4,2)],[(5,.5),(7,.5),(9,1),(7,1)],[(6,1),(4,1),(2,1)],
 [(1,.75),(3,.75),(5,1.5)],[(4,.5),(6,.5),(8,1),(6,1)],[(7,1),(4,1),(2,1)],[(0,3)]],
 'reed','harp'),
 'sea':(57,72,3,MIN,[0,5,2,6,0,3,5,4,2,6,0,5,3,4,0,0],
 [[(0,1.5),(4,1.5)],[(5,2),(3,1)],[(2,1),(4,2)],[(6,1.5),(4,1.5)],[(7,2),(5,1)],[(3,3)],[(5,1),(8,2)],[(4,2),(1,1)],
 [(2,1.5),(6,1.5)],[(5,1),(4,2)],[(0,1),(2,.5),(4,1.5)],[(3,2),(5,1)],[(7,1.5),(5,1.5)],[(4,2),(1,1)],[(2,1),(0,2)],[(0,3)]],
 'flute','strings'),
 'danger':(50,132,4,MIN,[0,1,0,6,0,3,1,4,0,5,3,1,0,6,4,0],
 [[(0,.5),(0,.5),(3,1),(1,.5),(4,1.5)],[(1,1),(5,.5),(3,.5),(1,2)],[(0,.5),(2,.5),(4,1),(7,1),(6,1)],[(6,1),(5,1),(3,1),(1,1)],
 [(0,1),(4,.5),(5,.5),(4,2)],[(3,.5),(5,.5),(7,1),(8,1),(6,1)],[(1,1),(3,1),(5,1),(3,1)],[(4,.5),(6,.5),(8,1),(6,2)],
 [(7,1),(4,1),(2,.5),(3,.5),(0,1)],[(5,1),(8,.5),(10,.5),(8,2)],[(3,1),(5,1),(7,1),(6,1)],[(5,.5),(3,.5),(1,2),(2,1)],
 [(0,1),(4,1),(6,.5),(5,.5),(3,1)],[(6,.5),(5,.5),(3,1),(1,2)],[(4,1),(6,.5),(8,.5),(4,2)],[(0,4)]],
 'horn','strings')
}
def midi(root,scale,degree):return root+scale[degree%7]+12*(degree//7)
def note(mix,start,dur,n,amp,kind,rng):
    # Individual timing, phase, vibrato, bow/breath and articulated envelope.
    start=max(0,int((start+rng.uniform(-.012,.012))*SR))
    count=min(len(mix)-start,int((dur+.18)*SR))
    if count<=0:return
    t=np.arange(count,dtype=np.float64)/SR
    f=440*2**((n-69)/12)
    v=0.0035 if kind in ('strings','horn','reed') else 0.002
    ph=2*np.pi*f*t+(v*f/5.2)*np.sin(2*np.pi*5.2*t+rng.uniform(0,6.28))
    if kind=='harp':
        env=(1-np.exp(-t*120))*np.exp(-t*3.4)*np.clip((dur+.18-t)/.18,0,1); h=[1,.50,.27,.12,.09]
    elif kind=='drum':
        env=np.exp(-t*8)*np.clip(t*100,0,1);h=[1,.24,.17]
        ph=2*np.pi*f*t+4*np.exp(-t*25)
    else:
        a={'flute':.065,'reed':.045,'horn':.085,'strings':.15}[kind]
        env=np.minimum(t/a,1)*np.clip((dur+.18-t)/.19,0,1)*(0.87+.13*np.sin(np.pi*np.clip(t/dur,0,1)))
        h={'flute':[1,.19,.045,.01],'reed':[1,.20,.43,.045,.16,.024], 'horn':[1,.64,.24,.18,.09,.06], 'strings':[1,.50,.35,.22,.14,.10,.065]}[kind]
    sig=np.zeros_like(t)
    for i,g in enumerate(h,1):
        if f*i<SR/2-100:sig+=g*np.sin(i*ph+rng.uniform(-.16,.16))
    if kind=='strings':sig=.80*sig+.20*np.sin(ph*1.003+.4)
    mix[start:start+count]+=(sig/sum(h)*env*amp).astype(np.float32)
def render(scene,variant):
    root,bpm,meter,scale,chords,phrases,lead,accomp=SCORES[scene]
    if variant: bpm=round(bpm*.89); lead={'flute':'reed','reed':'flute','horn':'strings'}[lead]
    beat=60/bpm; dur=len(chords)*meter*beat+2.2
    rng=np.random.default_rng(3811+list(SCORES).index(scene)*37+variant)
    mix=np.zeros(round(dur*SR),np.float32)
    for bar,(chord,phrase) in enumerate(zip(chords,phrases)):
        base=bar*meter*beat; phrase_peak=.73+.27*math.sin(math.pi*(bar+.5)/len(chords))
        busy=scene in ('field','danger'); quiet=scene=='sea'
        chordnotes=[midi(root-12,scale,chord+i) for i in (0,2,4)]
        # compact voice leading, bass and upper sustained inner voices
        bass=midi(root-24,scale,chord)
        while bass<38:bass+=12
        note(mix,base,meter*beat*.93,bass,.13*phrase_peak,'strings',rng)
        for k,n in enumerate(chordnotes[1:]):
            note(mix,base+(.03*k),meter*beat*.88,n,.075*phrase_peak,'strings',rng)
        if not quiet or bar%2==0:
            step=.5 if busy else 1
            for j in range(round(meter/step)):
                n=chordnotes[[0,2,1,2][j%4]]+12
                note(mix,base+j*step*beat,step*beat*.85,n,.095*(1.12 if j==0 else .7)*phrase_peak,'harp' if variant or not busy else accomp,rng)
        # B section adds countermelody, with explicit rests.
        if 8<=bar<14 and (bar%2==0 or busy):
            n=midi(root-12,scale,chord+4)
            note(mix,base+beat,meter*beat*.57,n,.085*phrase_peak,'reed' if lead!='reed' else 'flute',rng)
        pos=0
        for j,(deg,lenb) in enumerate(phrase):
            # variation uses same theme with restrained octave changes and instrument swap
            n=midi(root,scale,deg)
            if variant and bar in (4,5,10,11) and j==0:n-=12
            end=.96 if lenb>=1 else .83
            note(mix,base+pos*beat,lenb*beat*end,n,.24*phrase_peak*(1.07 if j==0 else .92),lead,rng)
            pos+=lenb
        if busy:
            for j in ([0,2,3] if scene=='danger' else [0,2]):
                note(mix,base+j*beat,.55,36 if j==0 else 43,.15 if scene=='danger' else .055,'drum',rng)
    # Short, quiet, diffuse room tail. Avoid clipping, normalize to modest peak.
    dry=mix.copy()
    for delay,g in [(0.043,.12),(.087,.09),(.151,.07),(.231,.045),(.39,.025)]:
        d=int(delay*SR);mix[d:]+=dry[:-d]*g
    # Keep the actual metrical boundary; room/release tail is mixed into the next
    # arrangement instead of fading to silence and waiting for a server tick.
    return mix,round(len(chords)*meter*beat*SR)

def loop_pair(scene):
    parts=[render(scene,i) for i in range(2)]
    body=[v[:n].copy() for v,n in parts]
    for i,(v,n) in enumerate(parts):
        target=body[(i+1)%2];tail=v[n:n+len(target)]
        target[:len(tail)]+=tail
    mix=np.concatenate(body)
    # Seam is periodic. Short interpolation removes a residual sample step
    # without fading the music to zero or creating a gap.
    seam=round(SR*.008)
    jump=float(mix[-1]-mix[0])
    mix[:seam]+=jump*np.linspace(1,0,seam,dtype=np.float32)
    mix*=.72/max(.01,np.max(np.abs(mix)))
    name=scene+'_loop'
    with wave.open(str(OUT/(name+'.wav')),'wb') as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((mix*32767).astype('<i2').tobytes())
    # Only remove our exact superseded generated arrangement files, never user assets.
    for i in (1,2):
        old=OUT/(f'{scene}_{i}.wav')
        if old.is_file():old.unlink()
    return {'id':'lanternmap.music.'+name,'seconds':round(len(mix)/SR,4),'seams':[0,parts[0][1]],'loop':True}

def main():
    tracks={s:[loop_pair(s)] for s in SCORES}
    path=ROOT/'resource_pack/sounds/sound_definitions.json'
    defs=json.loads(path.read_text(encoding='utf8'))
    for scene in SCORES:
        for i in (1,2):defs['sound_definitions'].pop(f'lanternmap.music.{scene}_{i}',None)
    for rows in tracks.values():
        for row in rows:
            name=row['id'].split('.')[-1]
            defs['sound_definitions'][row['id']]={'category':'music','sounds':[{'name':'sounds/music/'+name,'stream':True,'is3D':False}]}
    path.write_text(json.dumps(defs,indent=2)+'\n',encoding='utf8')
    (ROOT/'behavior_pack/scripts/music_tracks.js').write_text('export const TRACKS = '+json.dumps(tracks,indent=2)+';\n',encoding='utf8')
    print('Original seamless music:',sum(len(v) for v in tracks.values()),'loops',round(sum(r['seconds'] for v in tracks.values() for r in v)),'seconds')
if __name__=='__main__':main()
