// Extra motion layer for tdm.html: icons, line-art illustrations, card spotlight,
// shine sweeps, letter stagger, particles, radar rings, ammo counter, rays, camera moves.
(function(){
const I={
 helmet:'M4 15a8 8 0 0 1 16 0 M2 15h20 M6 15v2a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-2 M12 7v3',
 ranger:'M2 20l7-11 4 6 3-4 6 9z M17 3l.9 1.9 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3z',
 border:'M5 21V9l3-4 3 4v12 M5 13h6 M14 21v-6 M18 21v-6 M22 21v-6 M13 17h10',
 tank:'M2 15h18l2 3-2 3H4l-2-3z M6 15v-3h9v3 M15 13h7 M6 18h.01 M10 18h.01 M14 18h.01 M18 18h.01',
 radio:'M12 10v11 M8 21l4-11 4 11 M9.4 17h5.2 M8.5 6.5a5 5 0 0 1 7 0 M5.5 3.5a9 9 0 0 1 13 0 M11 9a1 1 0 1 0 2 0a1 1 0 1 0-2 0',
 bridge:'M2 15h20 M2 15c3-6 7-8 10-8s7 2 10 8 M7 10.5V15 M12 7v8 M17 10.5V15 M4 15v5 M20 15v5',
 cannon:'M9 15l11-7 1.5 2.4-10.8 7 M3 21h12 M5 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
 shield:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M12 8l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z',
 eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
 wrench:'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z',
 clip:'M6 4h12v17H6z M9 2h6v4H9z M9 10h6 M9 14h6 M9 18h4',
 truck:'M2 6h12v10H2z M14 9h4l4 4v3h-8 M4 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M15 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
 crate:'M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10 M7.5 5l9 4',
 med:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
 book:'M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2z M22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z',
 people:'M5 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M2 20a6 6 0 0 1 12 0 M14 5.2a3 3 0 1 1 0 5.6 M16 14a6 6 0 0 1 6 6',
 shirt:'M8 3l-5 3 2 5 3-1v11h8V10l3 1 2-5-5-3a4 4 0 0 1-8 0z',
 rifle:'M2 13h14l2-2h4v3h-5l-1 2h-3l-1 4H9l1-4H2z',
 star:'M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21l1.5-7L2 9.3l7-.8z',
 cross:'M12 2v4 M12 18v4 M2 12h4 M18 12h4 M5 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0'
};
const svg=(name,sw=2,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${I[name].split(/ (?=M)/).map(d=>`<path pathLength="1" d="${d}"/>`).join('')}</svg>`;

const css=`
.card{position:relative;overflow:hidden}
.card .wm{position:absolute;right:calc(var(--s)*14px);top:50%;width:calc(var(--s)*76px);height:calc(var(--s)*76px);margin-top:calc(var(--s)*-38px);color:var(--ac);opacity:.22}
.card .shine{position:absolute;top:0;bottom:0;width:40%;left:0;background:linear-gradient(100deg,transparent,rgba(255,255,255,.22),transparent);transform:translateX(-150%)}
.card .nm{padding-right:calc(var(--s)*80px)}
.chip b svg{width:62%;height:62%}
.row .ri{width:calc(var(--s)*46px);height:calc(var(--s)*46px);opacity:.85;flex:0 0 auto}
.hero{position:absolute;z-index:-1;pointer-events:none}
.hero svg{width:100%;height:100%;display:block}
.bignum{position:absolute;z-index:-1;right:-30px;top:-40px;font-family:'Inter Display';font-weight:900;font-size:440px;line-height:1;color:transparent;-webkit-text-stroke:3px var(--ac);opacity:.28}
.ch{display:inline-block}
.count{font-size:calc(var(--s)*300px)!important}
.rw{display:inline-block;font-style:normal}
.segs{display:flex;gap:calc(var(--s)*8px);margin-top:calc(var(--s)*18px)}
.segs i{flex:1;height:calc(var(--s)*20px);border-radius:4px;background:rgba(242,238,223,.12)}
.ring{position:absolute;border:3px solid #E0B43A;border-radius:50%;z-index:-1}
#rays{position:absolute;left:50%;top:50%;width:2600px;height:2600px;margin:-1300px 0 0 -1300px;z-index:-1;
 background:repeating-conic-gradient(from 0deg,rgba(224,180,58,.16) 0deg 6deg,transparent 6deg 18deg);
 -webkit-mask:radial-gradient(circle,#000 10%,transparent 55%);mask:radial-gradient(circle,#000 10%,transparent 55%)}
#parts{position:absolute;inset:0;z-index:1;pointer-events:none}
#parts i{position:absolute;border-radius:50%;background:#E0B43A}
.uline{height:calc(var(--s)*10px);background:var(--c2);border-radius:6px;margin-top:calc(var(--s)*14px);transform-origin:left;width:62%}
`;
document.head.insertAdjacentHTML('beforeend',`<style>${css}</style>`);

const SC=scenes; // from main script
const keyT=(el,sc)=>{const k=el.dataset.k;return TM&&k&&TM.k[k]!=null?TM.k[k]+(+el.dataset.o||0):sc.in+(+el.dataset.d||0);};
const sceneOf=el=>SC.find(s=>s.el.contains(el));

// --- particles
const parts=document.createElement('div'); parts.id='parts'; document.body.insertBefore(parts,document.getElementById('top'));
const P=[]; let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
for(let i=0;i<46;i++){const e=document.createElement('i');const s=2+rnd()*5;e.style.width=e.style.height=s+'px';parts.appendChild(e);P.push({e,x:rnd()*1080,y:rnd()*1920,v:12+rnd()*30,ph:rnd()*6.28,a:.15+rnd()*.35});}

// --- card icons + shine
const cardIcon={c_ramd:'helmet',c_rrd:'ranger',c_rs:'border',c_kad:'tank',c_rsd:'radio',c_rajd:'bridge',c_rad:'cannon',c_kptd:'shield',c_krd:'eye',c_kjljd:'wrench',c_kpa:'clip',c_kpd:'truck',c_kod:'crate',c_kkd:'med',c_kagat:'book'};
const cards=[...document.querySelectorAll('.card')].map(c=>{
  c.insertAdjacentHTML('beforeend',svg(cardIcon[c.dataset.k]||'star',1.8,'wm')+'<i class="shine"></i>');
  const sc=sceneOf(c); return {c,sc,wm:c.querySelector('.wm'),sh:c.querySelector('.shine'),paths:[...c.querySelectorAll('.wm path')]};
});
// chips: icon instead of number
const chipIc=['shirt','rifle','tank'];
document.querySelectorAll('.chip b').forEach((b,i)=>b.innerHTML=svg(chipIc[i],2.4));
// rows: icon after number
const rowIc=['cross','radio','crate'];
document.querySelectorAll('.row').forEach((r,i)=>r.querySelector('.n').insertAdjacentHTML('afterend',svg(rowIc[i],2,'ri')));
// section titles: split letters
const titles=[...document.querySelectorAll('.sec-title')].map(el=>{
  el.innerHTML=el.textContent.split(' ').map(w=>`<span style="white-space:nowrap;display:inline-block">${[...w].map(ch=>`<span class="ch">${ch}</span>`).join('')}</span>`).join(' ');
  return {el,sc:sceneOf(el),chs:[...el.querySelectorAll('.ch')]};
});
// roles: split words
const roles=[...document.querySelectorAll('.roles')].map(el=>{
  el.innerHTML=el.innerHTML.split(/<span>·<\/span>/).map(w=>`<em class="rw">${w.trim()}</em>`).join(' <span>·</span> ');
  return {el,sc:sceneOf(el),ws:[...el.querySelectorAll('.rw')]};
});
// big section numbers + hero art
const heroDef={0:[['helmet',640,{right:'-140px',bottom:'-80px'}],['cross',300,{left:'-60px',top:'40px'}]],
  2:[['star',560,{right:'-160px',bottom:'-120px'}]],
  3:[['tank',720,{right:'-200px',bottom:'-150px'}],['helmet',320,{right:'-40px',top:'-60px'}]],
  4:[['radio',640,{right:'-170px',bottom:'-150px'}],['cannon',330,{right:'-40px',top:'-40px'}]],
  5:[['truck',680,{right:'-200px',bottom:'-170px'}],['med',260,{right:'-10px',top:'-30px'}]],
  6:[['people',680,{right:'-170px',bottom:'-120px'}],['star',280,{left:'-60px',top:'-60px'}]],
  7:[['shield',560,{right:'-170px',bottom:'-140px'}]]};
const heroes=[];
Object.entries(heroDef).forEach(([i,list])=>{const sc=SC[+i];list.forEach(([n,sz,pos],j)=>{
  const h=document.createElement('div');h.className='hero';h.style.width=h.style.height=sz+'px';Object.assign(h.style,pos);
  h.style.color=getComputedStyle(sc.el).getPropertyValue('--ac')||'#C8B27A'; if(!h.style.color) h.style.color='#C8B27A';
  h.innerHTML=svg(n,j?0.7:0.5); sc.el.appendChild(h); heroes.push({h,sc,j,paths:[...h.querySelectorAll('path')]});
});});
const bignums=[];
[[3,'01'],[4,'02'],[5,'03']].forEach(([i,n])=>{const d=document.createElement('div');d.className='bignum';d.textContent=n;SC[i].el.appendChild(d);bignums.push({d,sc:SC[i]});});
// radar rings on hook
const rings=[0,1,2].map(()=>{const r=document.createElement('div');r.className='ring';SC[0].el.appendChild(r);return r;});
// ammo segments under counter
const cnt=document.getElementById('count'); cnt.insertAdjacentHTML('afterend','<div class="segs">'+'<i></i>'.repeat(16)+'</div>');
const segs=[...document.querySelectorAll('.segs i')];
// underline under "= 16 Kor & Rejimen"
const eqh=document.querySelector('[data-k="setiap"]'); eqh.insertAdjacentHTML('afterend','<div class="uline"></div>'); const ul=eqh.nextElementSibling;
// rays on final
const rays=document.createElement('div'); rays.id='rays'; SC[8].el.appendChild(rays);

const base=window.seek;
window.seek=t=>{
  base(t);
  // camera: slow push-in per scene + shake on big hits
  const hits=[(TM?TM.k.enambelas:13.4)+1.8, SC[8].in+0.55];
  let sh=0; hits.forEach(h=>{const x=t-h; if(x>0&&x<0.35) sh=Math.max(sh,(1-x/0.35));});
  SC.forEach(sc=>{ if(sc.el.style.display==='none') return;
    const len=Math.max(1,(sc.out===999?TOTAL:sc.out)-sc.in), z=1+0.035*clamp((t-sc.in)/len);
    const sh2=window.NO_SHAKE?0:sh, sx=sh2?Math.sin(t*90)*10*sh2:0, sy=sh2?Math.cos(t*77)*8*sh2:0;
    sc.el.style.transform+=` translate(${sx}px,${sy}px) scale(${z})`; });
  // particles drift up
  P.forEach(o=>{const y=((o.y-t*o.v)%2000+2000)%2000-40; o.e.style.transform=`translate(${o.x+Math.sin(t*0.6+o.ph)*30}px,${y}px)`; o.e.style.opacity=o.a*(0.6+0.4*Math.sin(t*1.3+o.ph));});
  // hero art: draw-on + parallax
  heroes.forEach(o=>{const a=o.sc.in+0.2+o.j*0.4, k=inOut(p(t,a,a+2.2));
    o.paths.forEach((pa,i)=>{pa.style.strokeDasharray='1';pa.style.strokeDashoffset=String(1-clamp(k*1.3-i*0.12));});
    o.h.style.opacity=(o.j?0.16:0.13);
    o.h.style.transform=`translate(${(1-outCubic(p(t,o.sc.in,o.sc.in+1.5)))*120+Math.sin(t*0.5+o.j)*14}px,${-(t-o.sc.in)*(o.j?6:3)}px) rotate(${Math.sin(t*0.3+o.j)*2}deg)`;});
  bignums.forEach(o=>{const k=outCubic(p(t,o.sc.in,o.sc.in+1.0));o.d.style.transform=`translateX(${(1-k)*300-(t-o.sc.in)*4}px)`;o.d.style.opacity=.28*k;});
  // section title letters
  titles.forEach(o=>{const a=o.sc.in+0.3; o.chs.forEach((c,i)=>{const x=p(t,a+i*0.035,a+i*0.035+0.5);c.style.transform=`translateY(${(1-outBack(x))*70}px) rotate(${(1-outCubic(x))*-8}deg)`;c.style.opacity=clamp(x*2);});});
  // roles: word pops
  roles.forEach(o=>{const a=keyT(o.el,o.sc); o.ws.forEach((w,i)=>{const x=p(t,a+i*0.14,a+i*0.14+0.45);w.style.transform=`scale(${x>0?0.5+0.5*outBack(x):0.5})`;w.style.opacity=clamp(x*2);});});
  // cards: icon draw-on, shine, spotlight on the one being spoken
  SC.forEach(sc=>{const cs=cards.filter(o=>o.sc===sc); if(!cs.length) return;
    const times=cs.map(o=>keyT(o.c,sc)); let act=-1; times.forEach((tt,i)=>{if(t>=tt) act=i;});
    const rolesT=(roles.find(r=>r.sc===sc)||{}); const endT=rolesT.el?keyT(rolesT.el,sc):1e9;
    cs.forEach((o,i)=>{const a=times[i];
      const k=outCubic(p(t,a+0.1,a+1.0)); o.paths.forEach(pa=>{pa.style.strokeDasharray='1';pa.style.strokeDashoffset=String(1-k);});
      o.wm.style.transform=`rotate(${(1-outBack(p(t,a+0.1,a+0.7)))*-25}deg) scale(${0.7+0.3*outBack(p(t,a+0.1,a+0.7))})`;
      o.sh.style.transform=`translateX(${-150+p(t,a+0.25,a+0.95)*420}%)`;
      const on=i===act && t<endT, sp=on?outCubic(p(t,a,a+0.35)):0;
      const dim=(act>i||t>=endT)?1:(on?1:1);
      o.c.style.background=on?`color-mix(in srgb, var(--ac) ${10+12*sp}%, rgba(242,238,223,.07))`:'rgba(242,238,223,.07)';
      o.c.style.boxShadow=on?`0 0 ${30*sp}px color-mix(in srgb, var(--ac) 35%, transparent)`:'none';
      o.wm.style.opacity=on?0.22+0.5*sp:0.22;
      if(t>=a) o.c.style.transform+=` translateX(${on?14*sp:0}px) scale(${on?1+0.03*sp:1})`;
      if(act>=0 && !on && t>=a && t<endT) o.c.style.opacity=String(parseFloat(o.c.style.opacity||1)*0.72*dim);
    });});
  // hook radar rings
  const r0=TM&&TM.k.q!=null?TM.k.q:2.8;
  rings.forEach((r,i)=>{const ph=((t-r0-i*0.8)%2.4+2.4)%2.4/2.4, on=t>r0+i*0.8; const s=200+ph*900;
    r.style.width=r.style.height=s+'px'; r.style.right=(-60+300-s/2)+'px'; r.style.top=(40+430-s/2)+'px'; r.style.opacity=on?(1-ph)*0.35:0;});
  // ammo segments follow the counter
  const CA=TM&&TM.k.enambelas!=null?TM.k.enambelas:13.4, n=16*outCubic(p(t,CA,CA+1.8));
  segs.forEach((s,i)=>{s.style.background=i<Math.round(n)?'#E0B43A':'rgba(242,238,223,.12)';s.style.transform=`scaleY(${i<Math.round(n)?1:0.6})`;});
  // underline
  ul.style.transform=`scaleX(${outCubic(p(t,keyT(eqh,SC[7])+0.3,keyT(eqh,SC[7])+1.0))})`;
  // final rays
  rays.style.opacity=outCubic(p(t,SC[8].in+0.4,SC[8].in+1.4));
  rays.style.transform=`rotate(${t*6}deg) scale(${0.6+0.4*outCubic(p(t,SC[8].in+0.4,SC[8].in+1.6))})`;
};
seek(0);
})();
