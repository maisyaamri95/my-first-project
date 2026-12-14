// Motion styles v7: HEADLINE WALL (hook + ending), UI WORLD (search bar + cursor in hook,
// floating app window in the intro), CHECKLIST POP (hook list + role checklists), ORBIT (Wataniah).
(function(){
const SC=scenes;
const keyT=(el,sc)=>{const k=el.dataset.k;return TM&&k&&TM.k[k]!=null?TM.k[k]+(+el.dataset.o||0):sc.in+(+el.dataset.d||0);};
const K=k=>TM&&TM.k[k]!=null?TM.k[k]:null;
const css=`
.wall{position:absolute;left:-400px;right:-400px;top:-500px;bottom:-500px;z-index:-2;transform:rotate(-9deg);display:flex;flex-direction:column;justify-content:center;gap:10px;pointer-events:none}
.wall div{white-space:nowrap;font-family:'Inter Display';font-weight:900;font-size:150px;line-height:1;letter-spacing:-.01em}
.wall .o{color:transparent;-webkit-text-stroke:2px rgba(200,178,122,.22)}
.wall .f{color:rgba(200,178,122,.07)}
.wall .g{color:transparent;-webkit-text-stroke:2px rgba(224,180,58,.35)}
.search{display:flex;align-items:center;gap:calc(var(--s)*18px);background:#F2EEDF;color:#16200F;border-radius:999px;padding:calc(var(--s)*20px) calc(var(--s)*26px);
  font-weight:600;font-size:calc(var(--s)*34px);line-height:1.2;box-shadow:0 24px 60px rgba(0,0,0,.35);position:relative;min-height:calc(var(--s)*96px)}
.search>svg{width:calc(var(--s)*40px);height:calc(var(--s)*40px);flex:0 0 auto}
.search .q{flex:1}
.search .caret{display:inline-block;width:3px;height:1em;background:#16200F;vertical-align:-0.12em;margin-left:2px}
.search .go{flex:0 0 auto;background:#16200F;color:#F2EEDF;border-radius:999px;padding:calc(var(--s)*10px) calc(var(--s)*22px);font-weight:800;font-size:calc(var(--s)*28px)}
.cursor{position:absolute;width:calc(var(--s)*64px);height:calc(var(--s)*64px);z-index:20;pointer-events:none;filter:drop-shadow(0 6px 10px rgba(0,0,0,.4))}
.ripple{position:absolute;border:4px solid #E0B43A;border-radius:50%;z-index:19;pointer-events:none}
.chip .cb{width:calc(var(--s)*44px);height:calc(var(--s)*44px);border:3px solid #C8B27A;border-radius:10px;display:grid;place-items:center;flex:0 0 auto}
.chip .cb svg{width:80%;height:80%;color:#16200F}
.win{background:rgba(22,32,15,.72);border:2px solid rgba(242,238,223,.18);border-radius:22px;margin-top:calc(var(--s)*26px);overflow:hidden;position:relative;box-shadow:0 30px 70px rgba(0,0,0,.45)}
.win .bar{display:flex;align-items:center;gap:10px;padding:calc(var(--s)*12px) calc(var(--s)*18px);background:rgba(242,238,223,.08);font-family:'JetBrains Mono';font-weight:700;font-size:calc(var(--s)*20px);letter-spacing:.12em;color:#C8B27A}
.win .bar i{width:14px;height:14px;border-radius:50%;background:#E4572E}.win .bar i:nth-child(2){background:#E0B43A}.win .bar i:nth-child(3){background:#A9C46C;margin-right:10px}
.win .rows{margin:0;padding:calc(var(--s)*14px)}
.roles{display:flex;flex-wrap:wrap;gap:calc(var(--s)*10px)}
.roles>span{display:none}
.roles .rw{display:inline-flex;align-items:center;gap:calc(var(--s)*10px);padding:calc(var(--s)*6px) calc(var(--s)*16px) calc(var(--s)*6px) calc(var(--s)*8px);border-radius:999px;
  background:color-mix(in srgb, var(--ac) 16%, transparent);border:2px solid color-mix(in srgb, var(--ac) 45%, transparent);font-size:calc(var(--s)*30px);line-height:1.2}
.roles .rw b{width:calc(var(--s)*34px);height:calc(var(--s)*34px);border-radius:50%;background:var(--ac);display:grid;place-items:center;flex:0 0 auto}
.roles .rw b svg{width:70%;height:70%;color:#16200F}
.orbit{position:relative;height:calc(var(--s)*330px);margin:calc(var(--s)*20px) 0 calc(var(--s)*10px)}
.orbit .core{position:absolute;left:50%;top:50%;width:calc(var(--s)*150px);height:calc(var(--s)*150px);margin:calc(var(--s)*-75px) 0 0 calc(var(--s)*-75px);border-radius:50%;
  background:#A9C46C;color:#16200F;display:grid;place-items:center;box-shadow:0 0 60px rgba(169,196,108,.45)}
.orbit .core svg{width:58%;height:58%}
.orbit .path{position:absolute;left:50%;top:50%;border:2px dashed rgba(242,238,223,.18);border-radius:50%}
.orbit .it{position:absolute;left:50%;top:50%;font-family:'Inter Display';font-weight:900;font-size:calc(var(--s)*30px);padding:6px 14px;border-radius:12px;color:#16200F;white-space:nowrap}
`;
document.head.insertAdjacentHTML('beforeend',`<style>${css}</style>`);
const ico=(d,sw=3)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${d.split(/ (?=M)/).map(x=>`<path pathLength="1" d="${x}"/>`).join('')}</svg>`;
const CHECK='M5 12.5l4.5 4.5L19 7.5';

// ---------- HEADLINE WALL
function wall(sc,phrase,cls){
  const w=document.createElement('div'); w.className='wall';
  const rows=[]; for(let i=0;i<11;i++){const d=document.createElement('div'); d.className=cls[i%cls.length]; d.textContent=(phrase+' ').repeat(6); w.appendChild(d); rows.push(d);}
  sc.el.appendChild(w); return {w,rows,sc};
}
const walls=[wall(SC[0],'KOR & REJIMEN • TENTERA DARAT •',['o','f','o','g']), wall(SC[8],'GAGAH SETIA •',['o','g','f'])];

// ---------- UI WORLD 1: search bar + cursor (hook)
const sEl=document.querySelector('[data-k="berapa"]'); const QTXT='Tentera Darat Malaysia ada berapa Kor & Rejimen?';
sEl.className='search'; sEl.removeAttribute('data-d');
sEl.innerHTML=ico('M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M21 21l-6-6',2.6)+'<span class="q"></span><i class="caret"></i><span class="go">Cari</span>';
const sq=sEl.querySelector('.q'), caret=sEl.querySelector('.caret'), go=sEl.querySelector('.go');
const cur=document.createElement('div'); cur.className='cursor';
cur.innerHTML='<svg viewBox="0 0 24 24"><path d="M4 2l15 11-6.5 1 3.6 7-3 1.5-3.6-7L4 20z" fill="#F2EEDF" stroke="#16200F" stroke-width="1.4" stroke-linejoin="round"/></svg>';
SC[0].el.appendChild(cur);
const rip=document.createElement('div'); rip.className='ripple'; SC[0].el.appendChild(rip);

// ---------- CHECKLIST POP (hook 2 chips)
const chips=[...document.querySelectorAll('.chip')]; chips.forEach(c=>c.insertAdjacentHTML('afterbegin','<span class="cb">'+ico(CHECK,3.4)+'</span>'));

// ---------- UI WORLD 2: floating app window around the 3 kelompok rows
const rowsEl=SC[2].el.querySelector('.rows'); const win=document.createElement('div'); win.className='win';
win.innerHTML='<div class="bar"><i></i><i></i><i></i>TDM / KELOMPOK UTAMA</div>'; rowsEl.parentNode.insertBefore(win,rowsEl); win.appendChild(rowsEl);
const rows=[...rowsEl.querySelectorAll('.row')];
const cur2=cur.cloneNode(true); SC[2].el.appendChild(cur2);
const rip2=rip.cloneNode(); SC[2].el.appendChild(rip2);

// ---------- role checklists (convert role words into check pills)
document.querySelectorAll('.roles .rw').forEach(w=>{w.innerHTML='<b>'+ico(CHECK,3.6)+'</b>'+w.textContent;});

// ---------- ORBIT (Wataniah)
const sc7=SC[6]; const h7=sc7.el.querySelector('.h1'); h7.style.fontSize='calc(var(--s)*92px)';
const orb=document.createElement('div'); orb.className='orbit';
orb.innerHTML='<div class="path"></div><div class="path"></div><div class="core">'+ico('M5 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M2 20a6 6 0 0 1 12 0 M14 5.2a3 3 0 1 1 0 5.6 M16 14a6 6 0 0 1 6 6',2.2)+'</div>';
h7.insertAdjacentElement('afterend',orb);
const OR=[['RAMD','#E4572E'],['RRD','#E4572E'],['RS','#E4572E'],['KAD','#E4572E'],['RSD','#E0B43A'],['RAJD','#E0B43A'],['RAD','#E0B43A'],['KPTD','#E0B43A'],['KRD','#E0B43A'],
 ['KJLJD','#7FB7A4'],['KPA','#7FB7A4'],['KPD','#7FB7A4'],['KOD','#7FB7A4'],['KKD','#7FB7A4'],['KAGAT','#7FB7A4']];
const its=OR.map(([n,c])=>{const d=document.createElement('div');d.className='it';d.textContent=n;d.style.background=c;orb.appendChild(d);return d;});
const paths=[...orb.querySelectorAll('.path')];

const base=window.seek;
window.seek=t=>{
  base(t);
  // headline wall: rows slide in staggered, then drift in alternating directions
  walls.forEach(o=>{const a=o.sc.in; o.rows.forEach((r,i)=>{const k=outCubic(p(t,a+i*0.05,a+i*0.05+0.9)); const dir=i%2?1:-1;
    r.style.transform=`translateX(${dir*((1-k)*900+(t-a)*(40+i*4))-600}px)`; r.style.opacity=k;});});
  // search bar typing + cursor click
  const kb=K('berapa')??1.6, kr=K('korrej')??2.4, tEnd=Math.max(kb+1.2,kr-0.5);
  const sk=p(t,kb-0.2,kb+0.4); sEl.style.opacity=outCubic(sk); sEl.style.transform=`perspective(1200px) rotateX(${(1-outCubic(sk))*50}deg) scale(${0.8+0.2*outBack(sk)})`;
  const n=Math.round(QTXT.length*p(t,kb+0.3,tEnd)); sq.textContent=QTXT.slice(0,n);
  caret.style.opacity=(Math.floor(t*2.5)%2===0||n<QTXT.length)?1:0;
  const sr=sEl.getBoundingClientRect(), gr=go.getBoundingClientRect(), pr=SC[0].el.getBoundingClientRect();
  const tx=gr.left+gr.width*0.5-pr.left, ty=gr.top+gr.height*0.6-pr.top;
  const mv=inOut(p(t,tEnd-0.2,kr-0.1)), cx=tx+(1-mv)*260, cy=ty+(1-mv)*380;
  const click=p(t,kr-0.1,kr+0.15);
  cur.style.left=cx+'px'; cur.style.top=cy+'px'; cur.style.opacity=clamp(p(t,tEnd-0.4,tEnd-0.1))*(1-p(t,kr+0.8,kr+1.2));
  cur.style.transform=`scale(${click>0&&click<1?0.82:1})`;
  go.style.transform=`scale(${click>0&&click<1?0.9:1})`; go.style.background=click>=1?'#E0B43A':'#16200F'; go.style.color=click>=1?'#16200F':'#F2EEDF';
  const rp=p(t,kr,kr+0.6); rip.style.width=rip.style.height=(20+rp*220)+'px'; rip.style.left=(tx-(10+rp*110))+'px'; rip.style.top=(ty-(10+rp*110))+'px'; rip.style.opacity=rp>0&&rp<1?1-rp:0;
  // checklist pop on the hook list
  chips.forEach(c=>{const a=keyT(c,SC[1])+0.35, x=p(t,a,a+0.35); const cb=c.querySelector('.cb');
    cb.style.background=x>0?'#E0B43A':'transparent'; cb.style.borderColor=x>0?'#E0B43A':'#C8B27A';
    cb.style.transform=`scale(${x>0?0.6+0.4*outBack(x):1})`;
    c.querySelectorAll('.cb path').forEach(pa=>{pa.style.strokeDasharray='1';pa.style.strokeDashoffset=String(1-outCubic(x));});});
  // UI window: 3D float, cursor clicks each row when spoken
  const s3=SC[2], wa=keyT(rows[0],s3)-0.6, wk=outCubic(p(t,wa,wa+0.9));
  win.style.transform=`perspective(1600px) rotateX(${(1-wk)*35+4+Math.sin(t*0.7)*2}deg) rotateY(${-10+Math.sin(t*0.5)*4}deg) translateY(${(1-wk)*120}px)`;
  win.style.opacity=wk;
  let last=-1; rows.forEach((r,i)=>{if(t>=keyT(r,s3)) last=i;});
  rows.forEach((r,i)=>{const a=keyT(r,s3); r.style.background=i===last?'rgba(242,238,223,.18)':'rgba(242,238,223,.07)';});
  if(last>=0){const r=rows[last], rr=r.getBoundingClientRect(), p3=s3.el.getBoundingClientRect(), a=keyT(r,s3);
    const prev=last>0?rows[last-1].getBoundingClientRect():null;
    const x1=rr.left+rr.width*0.78-p3.left, y1=rr.top+rr.height*0.55-p3.top;
    const x0=prev?prev.left+prev.width*0.78-p3.left:x1+200, y0=prev?prev.top+prev.height*0.55-p3.top:y1+300;
    const m=inOut(p(t,a-0.1,a+0.35)); cur2.style.left=(x0+(x1-x0)*m)+'px'; cur2.style.top=(y0+(y1-y0)*m)+'px'; cur2.style.opacity=wk;
    const c2=p(t,a+0.35,a+0.55); cur2.style.transform=`scale(${c2>0&&c2<1?0.82:1})`;
    const r2=p(t,a+0.4,a+1.0); rip2.style.width=rip2.style.height=(20+r2*160)+'px'; rip2.style.left=(x1-(10+r2*80))+'px'; rip2.style.top=(y1-(10+r2*80))+'px'; rip2.style.opacity=r2>0&&r2<1?1-r2:0;
  } else {cur2.style.opacity=0; rip2.style.opacity=0;}
  // role checklists: tick draws after each pill pops
  document.querySelectorAll('.roles').forEach(el=>{const sc=SC.find(s=>s.el.contains(el)); const a=keyT(el,sc);
    el.querySelectorAll('.rw').forEach((w,i)=>{const x=p(t,a+i*0.14+0.2,a+i*0.14+0.5);w.querySelectorAll('path').forEach(pa=>{pa.style.strokeDasharray='1';pa.style.strokeDashoffset=String(1-outCubic(x));});});});
  // orbit
  const oa=sc7.in+0.9, ok=outCubic(p(t,oa,oa+1.2)), W=orb.clientWidth, H=orb.clientHeight, RX=W*0.46*ok, RY=H*0.36*ok;
  paths.forEach((pa,i)=>{const f=i?0.62:1; pa.style.width=(RX*2*f)+'px'; pa.style.height=(RY*2*f)+'px'; pa.style.marginLeft=(-RX*f)+'px'; pa.style.marginTop=(-RY*f)+'px'; pa.style.opacity=ok;});
  const core=orb.querySelector('.core'); core.style.transform=`scale(${outBack(p(t,oa-0.2,oa+0.5))*(1+0.05*Math.sin(t*4))})`;
  its.forEach((d,i)=>{const inner=i%3===1, f=inner?0.62:1, ang=i/its.length*Math.PI*2+(t-oa)*(inner?-0.55:0.4);
    const x=Math.cos(ang)*RX*f, y=Math.sin(ang)*RY*f, depth=(Math.sin(ang)+1)/2, ik=outBack(p(t,oa+i*0.06,oa+i*0.06+0.6));
    d.style.transform=`translate(-50%,-50%) translate(${x}px,${y}px) scale(${(0.72+0.38*depth)*ik})`;
    d.style.zIndex=depth>0.5?3:1; d.style.opacity=clamp(ik)*(0.5+0.5*depth); d.style.filter=depth<0.35?'blur(1px)':'none';});
};
seek(0);
})();
