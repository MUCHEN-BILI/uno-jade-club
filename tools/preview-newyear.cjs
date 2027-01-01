// Proof against the live cardHTML markup, with all four suits of chosen wilds.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..'),out=path.join(root,'promo','newyear-2027');
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const p=await browser.newPage({viewport:{width:1100,height:1230},deviceScaleFactor:2});
    await p.context().setOffline(true);
    await p.goto(pathToFileURL(path.join(root,'index.html')).href);
    const {rows,detail}=await p.evaluate(()=>{
      const card=(type,color,value,chosenColor)=>cardHTML({type,color,value,chosenColor},true,'newyear');
      const rows=['newyear','sanlian','starry','workshop'].map((id,i)=>{
        const frame=FRAMES[id],chip=TITLES[i===1?'triple':id];
        const cards=[['red','num',7],['yellow','num',3],['blue','draw2'],['green','reverse'],['wild','wd4'],['wild','wild',0,'green']].map(([color,type,value,chosenColor])=>cardHTML({color,type,value,chosenColor},true,id));
        cards.push(cardHTML(null,false,id));
        return `<section class="${id}"><header><small>${i?'0'+i:'2027'}</small><strong>${SKINS[id].name}</strong><hr>${frame.name}<div class="avatar-wrap"><div class="avatar" style="background-image:url(&quot;${AVATARS[i+1]}&quot;)"></div><div class="frame-ring has fr-${id}" style="--fc:${frame.color}"></div></div><span class="title-chip tt-legend tt-ach" style="--tc:${chip.color};--tc2:${chip.color2||'#6e153a'}">${chip.text}</span></header><article>${cards.join('')}</article></section>`;
      }).join('');
      const chosen=['red','yellow','blue','green'].map(color=>card('wd4','wild',0,color)).join('');
      return {rows,detail:`<aside><h1>元日金笺 <em>·</em> 2027</h1><article>${card('num','green',7)}${cardHTML(null,false,'newyear')}${card('wd4','wild')}</article><footer>${chosen}</footer></aside>`};
    });
    const src=fs.readFileSync(path.join(root,'index.html'),'utf8');
    const style=src.match(/<style>([\s\S]*?)<\/style>/)[1].replaceAll('url(assets/','url(../../assets/');
    const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>翡翠牌馆 · 2027 元旦</title><style>${style}</style>
<link rel="stylesheet" href="../../assets/skins/edition.css"><link rel="stylesheet" href="../../assets/skins/rewards.css">
<style>html,body{margin:0;display:block;background:#08161a;color:#f8d693;width:100%;height:100%;overflow:auto;font-family:'Microsoft YaHei',sans-serif}main{width:1100px;padding:18px;margin:auto}section{background:linear-gradient(110deg,#452138,#170f1d);margin-bottom:12px;border:1px solid #866037;border-radius:14px;padding:4px 38px 22px}section.newyear{background:linear-gradient(112deg,#6f0e1c,#280c14 68%,#102825);border-color:#e0ac51}section.starry{background:linear-gradient(110deg,#172e50,#0a1424)}section.workshop{background:linear-gradient(110deg,#33254e,#100c20)}header,article,footer{display:flex;justify-content:space-between;align-items:center}header{height:72px;gap:22px;margin-bottom:4px}strong{font-size:24px;letter-spacing:3px;color:#fff4d2}small{font:italic 700 26px Georgia}hr{border:0;height:1px;background:#fbca693f;flex:1}header .avatar-wrap,header .avatar{width:44px;height:44px;position:relative;border-radius:50%;background-size:cover}header .title-chip{background:var(--tc2);padding:4px 12px;border:1px solid var(--tc);color:#ffefce;border-radius:7px;font-size:15px}main>footer{padding:3px 10px;gap:12px}footer article{gap:7px}footer article .card{zoom:.48;flex:none}aside{width:1064px;margin-top:30px;background:radial-gradient(ellipse at 50% 38%,#732119,#270810 46%,#071e1c 96%);padding:34px 48px 48px;text-align:center;border:2px solid #c99247;border-radius:20px}aside h1{margin:0 0 34px;font:bold 40px Georgia,'Microsoft YaHei';color:#ffe2a0;letter-spacing:8px}aside article .card{zoom:2.82}aside footer{justify-content:center;gap:25px;margin-top:34px}aside footer .card{zoom:1.24}em{font-style:normal;color:#d89e58}</style>
<main>${rows}<footer>横屏预览</footer>${detail}</main><script>const foot=document.querySelector('main>footer');document.querySelectorAll('section article').forEach(el=>{const a=el.cloneNode(true);while(a.children.length>4)a.lastElementChild.remove();foot.append(a)});function fit(){document.querySelector('main').style.zoom=Math.min(1,innerWidth/1100)}fit();addEventListener('resize',fit)</script></html>`;
    const dest=path.join(out,'index.html');fs.writeFileSync(dest,html);await p.goto(pathToFileURL(dest).href);
    await p.evaluate(async()=>{await document.fonts.ready;for(const anim of document.getAnimations())if(anim.animationName==='newyearBloom'){anim.pause();anim.currentTime=930}});
    const bounds=await p.locator('main>footer').boundingBox();
    await p.screenshot({path:path.join(out,'compare.png'),clip:{x:0,y:0,width:1100,height:Math.ceil(bounds.y+bounds.height+14)}});
    await p.locator('aside').screenshot({path:path.join(out,'detail.png')});
    console.log(out);
  }finally{await browser.close()}
})();
