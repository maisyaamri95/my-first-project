// Professional layer (replaces fx3 Gen Z layer): no glitch, no punch, no shake.
// Clean role tags that slide in, and slow soft light rays behind the 16 counter and the final line.
(function(){
const SCN=scenes, K=TM?TM.k:{};
const css=`
.tag2{position:absolute;z-index:40;display:flex;flex-direction:column;gap:6px;padding:16px 26px 18px;border-radius:14px;
 background:rgba(22,32,15,.88);border:2px solid var(--tc);box-shadow:0 14px 34px rgba(0,0,0,.35);opacity:0;white-space:nowrap}
.tag2 small{font-family:'JetBrains Mono';font-weight:700;font-size:20px;letter-spacing:.2em;color:var(--tc)}
.tag2 b{font-family:'Inter Display';font-weight:800;font-size:40px;letter-spacing:-.005em;color:#F2EEDF;line-height:1}
#rays2{position:absolute;left:50%;top:50%;width:2400px;height:2400px;margin:-1200px 0 0 -1200px;z-index:4;pointer-events:none;opacity:0;
 background:repeating-conic-gradient(from 0deg,rgba(242,238,223,.06) 0 2deg,transparent 2deg 10deg);
 -webkit-mask:radial-gradient(circle,transparent 0 220px,#000 700px);mask:radial-gradient(circle,transparent 0 220px,#000 700px)}
`;
document.head.insertAdjacentHTML('beforeend',`<style>${css}</style>`);
const rays=document.createElement('div'); rays.id='rays2'; document.body.insertBefore(rays,document.getElementById('top'));
// [key time, label, text, colour, right edge x, y, scene index]
const TG=window.PRO_TAGS?[
 [K.r1,'PERANAN','Barisan hadapan','#E4572E',996,226,3],
 [K.r2,'PERANAN','Sokongan kepakaran','#E0B43A',996,226,4],
 [K.r3,'PERANAN','Tulang belakang organisasi','#7FB7A4',996,206,5],
]:[];
const tags=TG.filter(s=>s[0]!=null).map(([t,lab,txt,c,rx,y,si])=>{
  const e=document.createElement('div'); e.className='tag2'; e.style.setProperty('--tc',c);
  e.style.right=(1080-rx)+'px'; e.style.top=y+'px'; e.innerHTML=`<small>${lab}</small><b>${txt}</b>`; document.body.appendChild(e);
  return {e,t:t+0.1,sc:SCN[si]};
});
const base=window.seek;
window.seek=t=>{
  base(t);
  tags.forEach(o=>{ const x=outCubic(p(t,o.t,o.t+0.5)), out=p(t,o.sc.out-0.3,o.sc.out);
    o.e.style.opacity=String(x*(1-out)); o.e.style.transform=`translateY(${(1-x)*18}px)`; });
  const a16=K.enambelas!=null?K.enambelas:-9, aF=SCN[8].in;
  const v=Math.max(p(t,a16+0.3,a16+1.3)*(1-p(t,a16+3.0,a16+4.0)), p(t,aF+0.4,aF+1.4)*(1-p(t,aF+6,aF+7)));
  rays.style.opacity=String(v); rays.style.transform=`rotate(${t*3}deg)`;
};
seek(0);
})();
