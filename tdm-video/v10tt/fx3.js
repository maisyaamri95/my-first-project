// Gen Z layer: glitch cuts (RGB split, slice bars, flash), zoom punch on every beat,
// slapped-on stickers, hard shake, speed lines behind big numbers.
(function(){
const SCN=scenes, K=TM?TM.k:{};
const css=`
#flash{position:absolute;inset:0;background:#F2EEDF;z-index:60;opacity:0;pointer-events:none}
#gbars{position:absolute;inset:0;z-index:58;pointer-events:none;mix-blend-mode:difference}
#gbars i{position:absolute;left:0;right:0;display:block}
.stk{position:absolute;z-index:40;font-family:'Inter Display';font-weight:900;font-style:italic;letter-spacing:-.01em;
 font-size:calc(var(--s)*44px);line-height:1;padding:.26em .5em .3em;border-radius:.28em;color:#16200F;
 border:4px solid #16200F;box-shadow:7px 8px 0 #16200F;white-space:nowrap;opacity:0;transform-origin:50% 50%}
.stk small{display:block;font-family:'JetBrains Mono';font-style:normal;font-weight:700;font-size:.42em;letter-spacing:.14em;margin-bottom:.25em}
#slines{position:absolute;left:50%;top:50%;width:2400px;height:2400px;margin:-1200px 0 0 -1200px;z-index:4;pointer-events:none;opacity:0;
 background:repeating-conic-gradient(from 0deg,rgba(242,238,223,.10) 0 1.2deg,transparent 1.2deg 6deg);
 -webkit-mask:radial-gradient(circle,transparent 0 260px,#000 520px);mask:radial-gradient(circle,transparent 0 260px,#000 520px)}
`;
document.head.insertAdjacentHTML('beforeend',`<style>${css}</style>`);
const flash=document.createElement('div'); flash.id='flash'; document.body.appendChild(flash);
const gb=document.createElement('div'); gb.id='gbars'; document.body.appendChild(gb);
const COLS=['#E4572E','#7FB7A4','#E0B43A','#F2EEDF','#A9C46C'];
const bars=[...Array(9)].map(()=>{const e=document.createElement('i'); gb.appendChild(e); return e;});
const sl=document.createElement('div'); sl.id='slines'; document.body.insertBefore(sl,document.getElementById('top'));

// deterministic random
const rnd=(n)=>{const x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x);};

// stickers: [key time, text, small label, bg, x, y, rot, scene index]
const ST=[
 [K.korrej, 'TEKA DULU!', 'KOMEN JAWAPAN', '#E0B43A', 640, 330, 7, 0],
 [K.jom, 'GAS!', '', '#E4572E', 790, 1330, -9, 1],
 [K.enambelas!=null?K.enambelas+1.75:null, '16 TAU!', 'BUKAN 3, BUKAN 5', '#E0B43A', 640, 330, 8, 2],
 [K.r1, 'BARISAN DEPAN', 'MODE: TEMPUR', '#E4572E', 560, 300, 6, 3],
 [K.r2, 'PAKAR SOKONGAN', 'MODE: SUPPORT', '#E0B43A', 440, 212, -4, 4],
 [K.r3, 'TULANG BELAKANG', 'TANPA MEREKA? TAK JALAN', '#7FB7A4', 480, 188, 3, 5],
 [K.simpanan, 'SUKARELA', 'SEDIA BILA DIPANGGIL', '#A9C46C', 640, 212, -5, 6],
 [K.setiap, 'SALING LENGKAP', 'FAKTA', '#F2EEDF', 520, 212, -5, 7],
 [K.kongsi, 'SHARE KAT GENG!', 'JANGAN SIMPAN SORANG', '#E0B43A', 330, 1350, -5, 8],
];
const stk=ST.filter(s=>s[0]!=null).map(([t,txt,sm,bg,x,y,r,si])=>{
  const e=document.createElement('div'); e.className='stk'; e.style.background=bg; e.style.left=x+'px'; e.style.top=y+'px';
  e.innerHTML=(sm?`<small>${sm}</small>`:'')+txt; document.body.appendChild(e);
  return {e,t:t+0.15,r,sc:SCN[si]};
});

// punch moments: every keyed element + scene starts
const punches=Object.entries(K).filter(([k])=>k!=='q').map(([,v])=>v).concat(SCN.slice(1).map(s=>s.in)).sort((a,b)=>a-b);
const cuts=SCN.slice(1).map(s=>s.in);
const bigHits=[K.enambelas!=null?K.enambelas+1.8:null, SCN[8].in+0.55, K.setiap!=null?K.setiap:null].filter(v=>v!=null);

const base=window.seek;
window.seek=t=>{
  base(t);
  // glitch around each cut
  let g=0, gi=-1; cuts.forEach((c,i)=>{const x=t-c; if(x>-0.10&&x<0.24){const v=x<0?(x+0.10)/0.10:1-x/0.24; if(v>g){g=v;gi=i;}}});
  const fr=Math.floor(t*30);
  bars.forEach((b,i)=>{ if(g>0&&rnd(fr*13+i)<0.75*g){const h=8+rnd(fr*7+i)*90; b.style.top=(rnd(fr*3+i*11)*1920)+'px'; b.style.height=h+'px';
      b.style.background=COLS[(i+fr)%COLS.length]; b.style.opacity=String(0.35+0.5*rnd(fr+i)); b.style.transform=`translateX(${(rnd(fr*5+i)-0.5)*300}px)`;}
    else b.style.opacity='0'; });
  flash.style.opacity=String(Math.max(0,...cuts.map(c=>{const x=t-c; return x>=0&&x<0.12?0.55*(1-x/0.12):0;}),
    ...bigHits.map(h=>{const x=t-h; return x>=0&&x<0.16?0.4*(1-x/0.16):0;})));
  // punch: quick zoom kick on each beat
  let pk=0; punches.forEach(h=>{const x=t-h; if(x>=0&&x<0.28) pk=Math.max(pk,Math.pow(1-x/0.28,2));});
  // hard shake on big hits
  let sh=0; bigHits.forEach(h=>{const x=t-h; if(x>0&&x<0.4) sh=Math.max(sh,1-x/0.4);});
  SCN.forEach(sc=>{ if(sc.el.style.display==='none') return;
    let tr=` scale(${1+0.045*pk})`;
    if(sh) tr+=` translate(${Math.sin(t*110)*16*sh}px,${Math.cos(t*93)*12*sh}px) rotate(${Math.sin(t*70)*0.8*sh}deg)`;
    if(g>0){ const j=(rnd(fr*2.3)-0.5)*40*g; tr+=` translateX(${j}px) skewX(${(rnd(fr*4.1)-0.5)*10*g}deg)`;
      const o=Math.round(14*g); sc.el.style.filter=`drop-shadow(${o}px 0 0 rgba(228,40,60,.75)) drop-shadow(${-o}px 0 0 rgba(60,220,230,.75))`; }
    else sc.el.style.filter='';
    sc.el.style.transform+=tr; });
  // stickers: slap in, wobble, leave with scene
  stk.forEach(o=>{ const x=p(t,o.t,o.t+0.32), out=p(t,o.sc.out-0.15,o.sc.out+0.15);
    if(t<o.t||out>=1){o.e.style.opacity='0';return;}
    const s=x<1?2.2-1.2*outBack(x):1+0.03*Math.sin((t-o.t)*9);
    o.e.style.opacity=String(clamp(x*4)*(1-out));
    o.e.style.transform=`rotate(${o.r+(1-outCubic(x))*-18+Math.sin((t-o.t)*4)*1.5}deg) scale(${s*(1-0.4*out)})`; });
  // speed lines behind the 16 counter and the final shout
  const a16=K.enambelas!=null?K.enambelas:-9, aF=SCN[8].in;
  const sv=Math.max(p(t,a16,a16+0.3)*(1-p(t,a16+2.6,a16+3.4)), p(t,aF+0.4,aF+0.8)*(1-p(t,aF+3.5,aF+4.5)));
  sl.style.opacity=String(sv*0.9); sl.style.transform=`rotate(${t*40}deg) scale(${1+0.05*Math.sin(t*20)})`;
};
seek(0);
})();
