// Crest layer: each Kor/Rejimen crest slams in big at centre when it is named, then flies into its card.
// Wataniah crest becomes the orbit core; a slot-flip of crests behind the 16 counter; crest marquee at the end.
(function(){
const SCN=scenes, K=TM?TM.k:{}, BASE=(window.CREST_BASE||'../crests/');
const src=k=>BASE+k+'.png';
const css=`
.card .wm{display:none}
.card .crest{position:absolute;right:calc(var(--s)*16px);top:50%;height:calc(var(--s)*66px);transform:translateY(-50%);opacity:0;filter:drop-shadow(0 4px 8px rgba(0,0,0,.45))}
#hero{position:absolute;left:0;top:0;height:470px;z-index:46;opacity:0;transform-origin:0 0;pointer-events:none}
#heroLbl{position:absolute;z-index:47;left:540px;top:1215px;transform:translateX(-50%);opacity:0;font-family:'Inter Display';font-weight:900;font-style:italic;
 font-size:76px;line-height:1;padding:.14em .4em .2em;border-radius:.2em;color:#16200F;border:5px solid #16200F;box-shadow:8px 9px 0 #16200F;white-space:nowrap}
#heroDim{position:absolute;inset:0;z-index:45;opacity:0;pointer-events:none;background:radial-gradient(circle at 50% 46%,rgba(22,32,15,.35) 0 280px,rgba(10,14,7,.88) 720px)}
.orbit .core{background:none!important;box-shadow:none!important;overflow:visible}
.orbit .core img{position:absolute;left:50%;top:50%;height:128%;transform:translate(-50%,-50%);filter:drop-shadow(0 6px 14px rgba(0,0,0,.5))}
#slot{position:absolute;height:300px;z-index:6;opacity:0;pointer-events:none;filter:drop-shadow(0 8px 20px rgba(0,0,0,.5))}
#marq{position:absolute;left:0;right:0;top:1300px;height:520px;z-index:3;opacity:0;pointer-events:none;overflow:hidden}
#marq .row{position:absolute;left:0;white-space:nowrap;height:210px}
#marq img{height:210px;margin-right:40px;vertical-align:top}
`;
document.head.insertAdjacentHTML('beforeend',`<style>${css}</style>`);
const keys=Object.keys(K).filter(k=>k.startsWith('c_'));
const ACC={}; // accent per card from the scene
const cards=[...document.querySelectorAll('.card[data-k^="c_"]')].map(c=>{
  const k=c.dataset.k.slice(2), im=document.createElement('img'); im.className='crest'; im.src=src(k); c.appendChild(im);
  const sc=SCN.find(s=>s.el.contains(c));
  return {c,im,k,t:K[c.dataset.k],sc,ab:c.querySelector('.ab').textContent.trim(),
    bg:getComputedStyle(sc.el).getPropertyValue('--ac').trim()};
});
const dim=document.createElement('div'); dim.id='heroDim'; document.body.appendChild(dim);
const hero=document.createElement('img'); hero.id='hero'; document.body.appendChild(hero);
const lbl=document.createElement('div'); lbl.id='heroLbl'; document.body.appendChild(lbl);
// Wataniah: crest in the orbit core
const core=document.querySelector('.orbit .core'); let coreIm=null;
if(core){ core.innerHTML=''; coreIm=document.createElement('img'); coreIm.src=src('raw'); core.appendChild(coreIm); }
const shots=cards.map(o=>({t:o.t,k:o.k,lab:o.ab,bg:o.bg,target:o.im,land:o.im}));
if(coreIm) shots.push({t:SCN[6].in+0.45,k:'raw',lab:'WATANIAH',bg:'#A9C46C',target:coreIm,land:null});
shots.sort((a,b)=>a.t-b.t);
// slot flip behind the counter
const order=['ramd','rrd','rs','kad','rsd','rajd','rad','kptd','krd','kjljd','kpa','kpd','kod','kkd','kagat','raw'];
const slot=document.createElement('img'); slot.id='slot'; slot.src=src('ramd'); document.body.appendChild(slot);
order.forEach(k=>{const i=new Image(); i.src=src(k);});
// marquee on the final scene
const mq=document.createElement('div'); mq.id='marq';
const rowH=k=>k.map(x=>`<img src="${src(x)}">`).join('');
mq.innerHTML=`<div class="row" style="top:0">${rowH(order)}${rowH(order)}</div><div class="row" style="top:250px">${rowH(order.slice().reverse())}${rowH(order.slice().reverse())}</div>`;
document.body.appendChild(mq); const rows=[...mq.querySelectorAll('.row')];

const base=window.seek;
window.seek=t=>{
  base(t);
  // which shot is live
  let cur=null; shots.forEach(s=>{ if(t>=s.t-0.02 && t<s.t+1.1) cur=s; });
  cards.forEach(o=>{ o.im.style.opacity=t>=o.t+1.02?'1':'0'; });
  if(coreIm) coreIm.style.opacity=t>=SCN[6].in+1.5?'1':'0';
  if(cur){
    const x=t-cur.t; if(hero.dataset.k!==cur.k){hero.src=src(cur.k); hero.dataset.k=cur.k;}
    lbl.textContent=cur.lab; lbl.style.background=cur.bg||'#E0B43A';
    const W=470*hero.naturalWidth/(hero.naturalHeight||1)||366, H=470;
    const cx=540-W/2, cy=930-H/2;
    let X=cx,Y=cy,S=1,R=0,O=1,L=0,D=0;
    if(x<0.22){const k=outBack(clamp(x/0.22)); S=0.25+0.75*k; R=(1-k)*-25; O=clamp(x/0.08); L=k; D=clamp(x/0.15);}
    else if(x<0.72){S=1+0.02*Math.sin((x-0.22)*14); L=1; D=1;}
    else { const k=inOut(clamp((x-0.72)/0.32)); const r=cur.target.getBoundingClientRect();
      const tw=r.width||60, th=r.height||80; const tS=th/H;
      X=cx+(r.left-cx)*k; Y=cy+(r.top-cy)*k; S=1+(tS-1)*k; R=k*8*(1-k); L=1-clamp(k*3); D=1-k; O=x<1.04?1:0;
      if(!r.width){X=cx;Y=cy;S=1-k;} }
    hero.style.opacity=String(O); hero.style.transform=`translate(${X+(W*(1-S))/2*(x<0.72?1:0)}px,${Y+(H*(1-S))/2*(x<0.72?1:0)}px) rotate(${R}deg) scale(${S})`;
    const g=x<0.18?Math.round(16*(1-x/0.18)):0;
    hero.style.filter=g?`drop-shadow(${g}px 0 0 rgba(228,40,60,.8)) drop-shadow(${-g}px 0 0 rgba(60,220,230,.8))`:'drop-shadow(0 18px 40px rgba(0,0,0,.6))';
    lbl.style.opacity=String(L); lbl.style.transform=`translateX(-50%) rotate(-4deg) scale(${0.6+0.4*outBack(clamp(x/0.25))})`;
    dim.style.opacity=String(0.85*D);
  } else { hero.style.opacity='0'; lbl.style.opacity='0'; dim.style.opacity='0'; }
  // slot flip while the counter runs
  const a=K.enambelas!=null?K.enambelas:-99, sx=t-a;
  if(sx>=0 && sx<2.1){ const n=Math.min(15,Math.floor(16*outCubic(clamp(sx/1.8)))); const k=order[n];
    if(slot.dataset.k!==k){slot.src=src(k); slot.dataset.k=k;}
    slot.style.left='700px'; slot.style.top='560px';
    slot.style.opacity=String(clamp(sx/0.2)*(1-clamp((sx-1.7)/0.4))*0.95);
    slot.style.transform=`rotate(${6+Math.sin(sx*30)*2}deg) scale(${1+0.06*((sx*16)%1<0.3?1:0)})`;
  } else slot.style.opacity='0';
  // marquee
  const fi=SCN[8].in; const mo=outCubic(p(t,fi+0.6,fi+1.6));
  mq.style.opacity=String(0.5*mo);
  if(mo>0){ const W1=rows[0].scrollWidth/2||3000; const d=(t-fi)*90;
    rows[0].style.transform=`translateX(${-(d%W1)}px)`; rows[1].style.transform=`translateX(${-W1+(d%W1)}px)`; }
};
seek(0);
})();
