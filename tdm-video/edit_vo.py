# Cut filler sentences + tighten pauses from a voiceover, using word timestamps.
# usage: python3 edit_vo.py in.mp3 words.json out.wav out_words.json
import json,subprocess,sys,re,numpy as np
SR=48000
src,wj,out,outw=sys.argv[1:5]
raw=subprocess.run(['ffmpeg','-v','error','-i',src,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
a=np.frombuffer(raw,np.float32)
W=[w for w in json.load(open(wj))['words'] if w.get('type','word')=='word']
tok=[re.sub(r'[^a-z0-9]','',w['text'].lower()) for w in W]
def span(first,last,start=0):
    f=[re.sub(r'[^a-z0-9]','',x) for x in first.lower().split()]; l=[re.sub(r'[^a-z0-9]','',x) for x in last.lower().split()]
    i=next(i for i in range(start,len(tok)) if tok[i:i+len(f)]==f); j=next(j for j in range(i,len(tok)) if tok[j:j+len(l)]==l)+len(l)-1
    return i,j
drop=set()
def rm(f,l,start=0):
    i,j=span(f,l,start); drop.update(range(i,j+1)); return j
rm('Kenali Tentera Darat Malaysia Berapa','yang ada')
rm('Setiap kelompok memainkan','terpelihara')
j=0
for ac in ['R-A-M-D','R-R-D','R-S','K-A-D']:
    j=rm('atau '+ac,ac,j)
rm('Inilah keunikan','kekuatan Tentera Darat Malaysia')
keep=[i for i in range(len(W)) if i not in drop]
import os
MAXGAP,JOIN,PRE,POST=float(os.environ.get('MAXGAP',0.42)),float(os.environ.get('JOIN',0.38)),0.04,0.06
runs=[]; cur=[keep[0]]
for a_,b_ in zip(keep,keep[1:]):
    if b_!=a_+1 or W[b_]['start']-W[a_]['end']>MAXGAP: runs.append(cur); cur=[b_]
    else: cur.append(b_)
runs.append(cur)
pieces=[]; neww=[]; t=0.0
fade=int(0.008*SR)
for ri,r in enumerate(runs):
    s=max(0,W[r[0]]['start']-PRE); e=min(len(a)/SR,W[r[-1]]['end']+POST)
    seg=a[int(s*SR):int(e*SR)].copy()
    seg[:fade]*=np.linspace(0,1,fade); seg[-fade:]*=np.linspace(1,0,fade)
    if ri>0:
        prev=runs[ri-1][-1]; natural=W[r[0]]['start']-W[prev]['end']
        g=JOIN if r[0]!=prev+1 else min(natural,MAXGAP)
        sil=max(0,g-PRE-POST); pieces.append(np.zeros(int(sil*SR),np.float32)); t+=sil
    for i in r: neww.append(dict(W[i],start=round(t+W[i]['start']-s,3),end=round(t+W[i]['end']-s,3)))
    pieces.append(seg); t+=len(seg)/SR
y=np.concatenate(pieces)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-',out],input=y.tobytes(),check=True)
json.dump({'words':neww},open(outw,'w'))
print('dropped',len(drop),'words; new length %.2fs (was %.2fs)'%(len(y)/SR,len(a)/SR))
