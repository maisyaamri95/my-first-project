# Mix voiceover + sound effects placed on the motion timeline (timings.js)
import json,subprocess,numpy as np,re,sys
SR=48000
def load(f):
    raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(raw,np.float32).reshape(-1,2).copy()
TM=json.loads(re.search(r'window.TM=(.*);',open(sys.argv[2] if len(sys.argv)>2 else 'timings.js').read()).group(1))
S,K,T=TM['scenes'],TM['k'],TM['total']
out=np.zeros((int(T*SR)+SR,2),np.float32)
vo=load(sys.argv[3] if len(sys.argv)>3 else 'audio/vo_take1.mp3'); out[:len(vo)]+=vo
sfx={n:load(f'audio/sfx_{n}.mp3') for n in ['whoosh','pop','tick','boom','snare']}
peak={'whoosh':0.364,'pop':0.06,'tick':0.16,'boom':0.02,'snare':1.838}
ev=[]
def at(n,t,g): ev.append((n,t,g))   # t = moment the sound should hit
for i in range(1,9): at('whoosh',S[i]-0.05,0.75 if i in (3,4,5,6) else 0.5)
for i in (3,4,5,6): at('snare',S[i]+0.35,0.3)
at('boom',K['enambelas']+1.8,0.55); at('boom',S[8]+0.55,0.6)
for k in ['q','korrej','pakaian','senjata','kenderaan','jom','simpanan','setiap','terima']: at('pop',K[k]+0.08,0.45)
for d in (0.6,1.0,1.4,1.8): at('pop',S[7]+d+0.08,0.45)
for k in [k for k in K if k.startswith('c_')]+['satu','dua','tiga2','pernah']: at('tick',K[k]+0.06,0.35)
for k,n in (('r1',3),('r2',5),('r3',6)):
    for i in range(n): at('pop',K[k]+i*0.14+0.1,0.3)
# v7 motion styles: typing, cursor clicks, orbit, headline wall
kb,kr=K['berapa'],K['korrej']; tEnd=max(kb+1.2,kr-0.5); t=kb+0.3
while t<tEnd: at('tick',t,0.12); t+=0.11
at('pop',kr-0.05,0.55)
for k in ('satu','dua','tiga2'): at('pop',K[k]+0.42,0.3)
at('whoosh',S[6]+1.0,0.4); at('whoosh',0.15,0.35)
# Gen Z extras (v9+): glitch hit on every cut + beat bed, via env GLITCH / BEAT
import os
if os.environ.get('GLITCH'):
    sfx['glitch']=load(os.environ['GLITCH']); peak['glitch']=0.0
    for i in range(1,9): at('glitch',S[i]-0.08,0.5)
    at('glitch',K['enambelas']+1.8,0.35)
if os.environ.get('CRESTS')=='soft':
    for t0 in [K[k] for k in K if k.startswith('c_')]+[S[6]+0.45]:
        at('whoosh',t0+0.02,0.3); at('tick',t0+0.1,0.3); at('whoosh',t0+0.85,0.18)
elif os.environ.get('CRESTS'):
    for t0 in [K[k] for k in K if k.startswith('c_')]+[S[6]+0.45]:
        at('boom',t0+0.05,0.22); at('pop',t0+0.05,0.5); at('whoosh',t0+0.8,0.3)
if os.environ.get('BEAT'):
    bt=load(os.environ['BEAT']); out[:len(bt)]+=bt[:len(out)]*float(os.environ.get('BEATG','0.16'))
for n,t,g in ev:
    a=sfx[n]*g; s=int((t-peak[n])*SR)
    if s<0: a=a[-s:]; s=0
    out[s:s+len(a)]+=a[:len(out)-s]
out=out[:int(T*SR)]
m=np.abs(out).max(); 
if m>0.98: out*=0.98/m
out.astype(np.float32).tofile(sys.argv[1])
print(len(ev),'events, peak',round(float(m),3))
