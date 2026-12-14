// Part splitter: plays one slice of the master timeline (?part=N), with a title card before it
// (parts 2+) and a "bersambung" card after it (all but the last). Loaded last; wraps window.seek.
(function(){
const N=+(new URLSearchParams(location.search).get('part')||0); const P=(window.PARTS||{})[N]; if(!P) return;
const TOT=Object.keys(window.PARTS).length, SEG=P.t1-P.t0;
window.PART_LEN=P.intro+SEG+P.outro;
const css=`
.pcard{position:absolute;inset:0;z-index:90;background:#16200F;opacity:0;display:flex;flex-direction:column;justify-content:center;padding:0 110px 200px;overflow:hidden}
.pcard .bgc{position:absolute;inset:-10%;background:radial-gradient(circle at 30% 35%,rgba(224,180,58,.16),transparent 55%),radial-gradient(circle at 80% 80%,rgba(127,183,164,.12),transparent 50%)}
.pcard .k{font-family:'JetBrains Mono';font-weight:700;font-size:34px;letter-spacing:.2em;color:#C8B27A;text-transform:uppercase}
.pcard .big{font-family:'Inter Display';font-weight:900;font-size:220px;line-height:.9;letter-spacing:-.03em;color:#E0B43A;margin:26px 0 10px}
.pcard .big span{color:rgba(242,238,223,.35);font-size:.45em;letter-spacing:0}
.pcard .t{font-family:'Inter Display';font-weight:800;font-size:66px;line-height:1.08;color:#F2EEDF;max-width:860px}
.pcard .s{font-family:'Inter';font-weight:500;font-size:38px;color:rgba(242,238,223,.7);margin-top:34px}
.pcard .bar{height:10px;width:0;background:#E0B43A;border-radius:5px;margin-top:44px}
.pcard>*:not(.bgc){position:relative}
#top{right:300px!important}
#pbadge{position:absolute;right:84px;top:182px;z-index:20;font-family:'JetBrains Mono';font-weight:700;font-size:28px;letter-spacing:.14em;
 color:#16200F;background:#E0B43A;padding:10px 16px 9px;border-radius:10px}
`;
document.head.insertAdjacentHTML('beforeend',`<style>${css}</style>`);
const mk=(html)=>{const e=document.createElement('div'); e.className='pcard'; e.innerHTML='<div class="bgc"></div>'+html; document.body.appendChild(e); return e;};
const intro=P.intro?mk(`<div class="k">Kenali Tentera Darat Malaysia</div><div class="big">PART ${P.n}<span> / ${TOT}</span></div><div class="t">${P.title}</div><div class="bar"></div>`):null;
const outro=P.outro?mk(`<div class="k">Bersambung</div><div class="big">PART ${P.n+1}<span> / ${TOT}</span></div><div class="t">${P.next}</div><div class="s">Follow supaya tak terlepas.</div>`):null;
const badge=document.createElement('div'); badge.id='pbadge'; badge.textContent=`PART ${P.n}/${TOT}`; document.body.appendChild(badge);
const fill=document.getElementById('fill');
const anim=(card,x)=>{ if(!card) return; [...card.children].forEach((c,i)=>{ if(c.className==='bgc'){c.style.transform=`scale(${1+0.04*x})`;return;}
  const k=outCubic(clamp((x*3.2-0.18*i)/1)); c.style.opacity=String(k); c.style.transform=`translateY(${(1-k)*40}px)`;
  if(c.className==='bar') c.style.width=(outCubic(clamp(x*1.3))*420)+'px'; }); };
const base=window.seek;
window.seek=tau=>{
  let t, ci=0, co=0;
  if(tau<P.intro){ t=P.t0; ci=1; anim(intro,tau/P.intro); }
  else if(tau<P.intro+SEG){ t=P.t0+(tau-P.intro); const x=tau-P.intro; ci=intro?1-clamp(x/0.45):0; }
  else { t=P.t1; const x=tau-P.intro-SEG; co=clamp(x/0.45); anim(outro,x/Math.max(P.outro,0.1)); }
  base(Math.min(t,P.ve));
  if(intro) intro.style.opacity=String(ci);
  if(outro) outro.style.opacity=String(co);
  // per-part progress bar and badge
  if(fill) fill.style.width=(clamp((tau-P.intro)/SEG)*100)+'%';
  badge.style.opacity=String(clamp((tau-P.intro)/0.4)*(1-co));
};
seek(0);
})();
