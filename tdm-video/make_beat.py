# Synthesised trap-style beat (no samples, no credits) laid on the motion timeline.
# Drops out before each scene cut with a noise riser, slams back on the cut, ducks under the voice.
# usage: python3 make_beat.py timings.js voice.wav out_beat.wav out_glitch.wav
import json,re,sys,subprocess,numpy as np
SR=48000; rng=np.random.default_rng(7)
TM=json.loads(re.search(r'window.TM=(.*);',open(sys.argv[1]).read()).group(1))
S,T=TM['scenes'],TM['total']
N=int(T*SR); L=np.zeros(N); R=np.zeros(N)
def tt(d): return np.arange(int(d*SR))/SR
def kick():
    t=tt(0.45); f=48+110*np.exp(-t*28); ph=2*np.pi*np.cumsum(f)/SR
    return np.sin(ph)*np.exp(-t*7)*1.0 + np.sin(2*np.pi*3000*t)*np.exp(-t*300)*0.15
def bass808(f0=43.65,d=0.7):
    t=tt(d); ph=2*np.pi*np.cumsum(f0*(1+0.6*np.exp(-t*30)))/SR
    x=np.tanh(1.8*np.sin(ph))*np.exp(-t*2.6); return x*0.55
def hat(d=0.05,g=0.22):
    t=tt(d); n=rng.standard_normal(len(t)); n=np.diff(np.concatenate([[0],n]))  # crude highpass
    return n*np.exp(-t*90)*g
def clap():
    t=tt(0.25); n=rng.standard_normal(len(t)); env=np.exp(-t*22)
    for o in (0.0,0.011,0.022): env+= (t>=o)*np.exp(-(t-o)*160)*0.8
    b=np.convolve(n,np.ones(4)/4,'same')-np.convolve(n,np.ones(40)/40,'same')
    return b*env*0.5
def crash():
    t=tt(1.4); n=rng.standard_normal(len(t)); n=np.diff(np.concatenate([[0],n]))
    return n*np.exp(-t*3.2)*0.16
def riser(d):
    t=tt(d); n=rng.standard_normal(len(t)); n=np.diff(np.concatenate([[0],n]))
    return n*(t/d)**2*0.22
def put(x,t,g=1.0,pan=0.0):
    s=int(t*SR)
    if s<0: x=x[-s:]; s=0
    e=min(N,s+len(x));
    if e<=s: return
    L[s:e]+=x[:e-s]*g*(1-max(0,pan)); R[s:e]+=x[:e-s]*g*(1+min(0,pan))
import os
BPM=float(os.environ.get('BPM',140)); b=60/BPM; bar=4*b
cuts=S[1:]; end=float(os.environ['END']) if os.environ.get('END') else S[8]+4.5   # beat stops after the final shout
K,B8,HT,CL=kick(),bass808(),None,clap()
def muted(t): return any(c-0.55<=t<c for c in cuts) or t>=end
# pattern per bar (in 16ths): kick, clap, hats with rolls
kpat=[0,6,10]; cpat=[8];
t0=0.0; barn=0
while t0<T:
    for st in range(16):
        t=t0+st*b/4
        if t>=T: break
        if muted(t): continue
        if st in kpat: put(K,t,0.9); put(B8 if st==0 else bass808(43.65*(1.335 if barn%2 else 1),0.5),t,0.8)
        if st in cpat: put(CL,t,0.9)
        if st%2==0: put(hat(),t,0.9 if st%4==2 else 0.55, pan=0.25)
        if os.environ.get('ROLLS','1')=='1' and barn%2==1 and st in (13,14,15): put(hat(0.03,0.18),t,0.8,pan=0.25); put(hat(0.03,0.18),t+b/8,0.7,pan=0.25)
    t0+=bar; barn+=1
for c in cuts:
    put(riser(0.55),c-0.55,1.0); put(K,c,1.1); put(crash(),c,1.0)
put(K,end,1.2); put(crash(),end,1.3); put(bass808(43.65,1.6),end,1.0)
mix=np.stack([L,R],1)
# duck under the voice (sidechain from the voice envelope)
raw=subprocess.run(['ffmpeg','-v','error','-i',sys.argv[2],'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
v=np.frombuffer(raw,np.float32); env=np.zeros(N); n=min(N,len(v)); env[:n]=np.abs(v[:n])
w=int(0.05*SR); env=np.convolve(env,np.ones(w)/w,'same'); env=env/ (env.max()+1e-9)
duck=1-0.55*np.clip(env*6,0,1)
sm=int(0.08*SR); duck=np.convolve(duck,np.ones(sm)/sm,'same')
mix*=duck[:,None]
mix/=np.abs(mix).max()+1e-9
def wav(x,f):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-',f],input=x.astype(np.float32).tobytes(),check=True)
wav(mix,sys.argv[3])
# glitch one-shot: gated noise + square chirps (0.25 s)
t=tt(0.25); g=np.zeros(len(t))
for i in range(10):
    a=int(rng.uniform(0,0.22)*SR); d=int(rng.uniform(0.008,0.03)*SR)
    seg=np.arange(d)/SR; f=rng.uniform(300,3500)
    g[a:a+d]+=np.sign(np.sin(2*np.pi*f*seg))*0.5+rng.standard_normal(d)*0.4
g=np.round(g*6)/6*np.exp(-t*6); wav(np.stack([g,np.roll(g,90)],1)*0.7,sys.argv[4])
print('beat',round(T,1),'s')
