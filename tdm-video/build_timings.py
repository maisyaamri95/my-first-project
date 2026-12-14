# usage: python3 build_timings.py words.json out_dir speed
# Builds timings.js for tdm.html from word timestamps (anchors = phrases in the script).
import json,re,sys,math
W=json.load(open(sys.argv[1])); W=W.get('words',W) if isinstance(W,dict) else W
W=[w for w in W if w.get('type','word')=='word']
tok=[re.sub(r'[^a-z0-9]','',w['text'].lower()) for w in W]
def find(phrase,nth=1):
    p=phrase.lower().split(); tgt=next((i for i,x in enumerate(p) if x.startswith('*')),0)
    p=[re.sub(r'[^a-z0-9]','',x) for x in p]; c=0
    for i in range(len(tok)-len(p)+1):
        if tok[i:i+len(p)]==p:
            c+=1
            if c==nth: return W[i+tgt]['start']
    raise SystemExit('anchor not found: '+phrase)
F=float(sys.argv[3])
scenes=[0,find('Ramai antara'),find('Secara rasminya'),find('Kita mulakan'),find('Seterusnya ialah'),find('Kemudian kita'),find('Selain itu'),find('Kesimpulannya'),find('Tentera Darat Malaysia Gagah')]
A=dict(pernah='Pernah tak',berapa='*sebenarnya Tentera',korrej='banyak *Kor dan Rejimen Ramai',pakaian='pakaian seragam',senjata='senjata dan',kenderaan='kenderaan tentera',
 tetapi='Tetapi tahukah',jom='Jom kita',enambelas='enam belas',enambelas2='belas *Kor',tiga='*yang dibahagikan',satu='Satu Kelompok',dua='Dua Kelompok',tiga2='Tiga Kelompok Bantuan Perkhidmatan',
 c_ramd='ialah *Rejimen',c_rrd='Rejimen Renjer',c_rs='Rejimen Sempadan',c_kad='Kor Armor',r1='Secara ringkasnya',
 c_rsd='Rejimen Semboyan',c_rajd='Rejimen Askar Jurutera',c_rad='Rejimen Artileri',c_kptd='Kor Polis',c_krd='Kor Risik',r2='Setiap pasukan',
 jangan='Jangan salah',c_kjljd='Kor Jurutera Elektrik',c_kpa='Kor Perkhidmatan Am',c_kpd='Kor Perkhidmatan Diraja',c_kod='Kor Ordnans',c_kkd='Kor Kesihatan',c_kagat='Kor Agama',r3='Mereka bertanggungjawab',
 simpanan='pasukan simpanan',membantu='*yang berperanan',setiap='Sebaliknya *setiap',daripada='Daripada pasukan',terima='kongsikan video',kongsi='supaya lebih')
k={n:find(p) for n,p in A.items()}; k['q']=2.0
end=W[-1]['end']; total=math.ceil((end+3.6)*2)/2
k={n:round((v-0.12)/F,3) for n,v in k.items()}; k['q']=2.0
TM=dict(scenes=[round(s/F,3) for s in scenes],k=k,total=round(total/F*2)/2)
open(sys.argv[2]+'/timings.js','w').write('window.TM='+json.dumps(TM)+';\n')
print('scenes',TM['scenes'],'total',TM['total'])
