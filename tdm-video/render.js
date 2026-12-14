// usage: node render.js page.html outdir seconds fps scale   |  node render.js page.html outdir --stills t1,t2 scale
const {chromium}=require('playwright');
const path=require('path');
const [,,html,out,a3,a4,a5]=process.argv;
(async()=>{
  const b=await chromium.launch();
  const stills=a3==='--stills';
  const scale=stills?a5:a5; 
  const pg=await b.newPage({viewport:{width:1080,height:1920}});
  await pg.goto('file://'+path.resolve(html)+'?s='+(stills?(a5||1):(a5||1))+(process.env.QS||''));
  await pg.evaluate(()=>document.fonts.ready);
  require('fs').mkdirSync(out,{recursive:true});
  if(stills){
    for(const t of a4.split(',').map(Number)){
      await pg.evaluate(t=>window.seek(t),t);
      await pg.evaluate(()=>Promise.all([...document.images].filter(i=>!i.complete).map(i=>new Promise(r=>{i.onload=i.onerror=r;}))));
      await pg.screenshot({path:`${out}/t${String(t).padStart(5,'0')}.png`});
    }
  } else {
    const fps=+a4, n=Math.round(+a3*fps);
    const f0=+(process.env.F0||0), f1=+(process.env.F1||n);
    for(let i=f0;i<Math.min(n,f1);i++){
      await pg.evaluate(t=>window.seek(t),i/fps);
      await pg.evaluate(()=>Promise.all([...document.images].filter(i=>!i.complete).map(i=>new Promise(r=>{i.onload=i.onerror=r;}))));
      await pg.screenshot({path:`${out}/f${String(i).padStart(4,'0')}.png`});
    }
  }
  await b.close();
})();
