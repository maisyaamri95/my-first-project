# Build per-part audio: slice of the master voice+SFX mix, silence under the cards, slow beat on top.
# usage: python3 make_parts_audio.py master.f32 v12/timings.js v12/parts.js outdir
import json,re,sys,os,subprocess,numpy as np
SR=48000
m=np.fromfile(sys.argv[1],np.float32).reshape(-1,2)
TM=json.loads(re.search(r'window.TM=(.*);',open(sys.argv[2]).read()).group(1))
P=json.loads(re.sub(r'(\d+):\{',r'"\1":{',re.sub(r"(\w+):",r'"\1":',re.search(r'window.PARTS=(\{.*\});',open(sys.argv[3]).read(),re.S).group(1)).replace("'",'"')).replace('""','"'))
out=sys.argv[4]; os.makedirs(out,exist_ok=True)
for k,p in P.items():
    seg=m[int(p['t0']*SR):int(p['t1']*SR)]
    pad=lambda d: np.zeros((int(d*SR),2),np.float32)
    a=np.concatenate([pad(p['intro']),seg,pad(p['outro'])]); T=len(a)/SR
    sc=[0.0]+[p['intro']+s-p['t0'] for s in TM['scenes'] if p['t0']+0.5<s<p['t1']]
    if p['outro']: sc.append(p['intro']+p['t1']-p['t0'])
    tj=f'{out}/p{k}_t.js'; open(tj,'w').write('window.TM='+json.dumps({'scenes':sc,'k':{},'total':T})+';')
    vw=f'{out}/p{k}_v.wav'; subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-',vw],input=a.tobytes(),check=True)
    end=T-0.5 if not p['outro'] else T-0.2
    env=dict(os.environ,BPM='88',ROLLS='0',END=str(end))
    subprocess.run(['python3','make_beat.py',tj,vw,f'{out}/p{k}_b.wav',f'{out}/p{k}_g.wav'],env=env,check=True)
    b=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{out}/p{k}_b.wav','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).reshape(-1,2)
    n=min(len(a),len(b)); a[:n]+=b[:n]*float(os.environ.get('BEATG','0.35'))
    a/=max(1.0,np.abs(a).max()/0.98); a.astype(np.float32).tofile(f'{out}/p{k}.f32')
    print('part',k,round(T,2),'s')
