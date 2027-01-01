// Build an offline proof using the actual game markup, including chosen wilds and all three avatar frames.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..'),out=path.join(root,'promo','reward-pair');
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const b=await chromium.launch({channel:'msedge',headless:true});
  try{
    const p=await b.newPage({viewport:{width:1000,height:989},deviceScaleFactor:2});
    await p.context().setOffline(true);
    await p.goto(pathToFileURL(path.join(root,'index.html')).href);
    const sections=await p.evaluate(()=>['sanlian','starry','workshop'].map((id,i)=>{
      const cards=[['red','num',7],['yellow','num',3],['blue','draw2'],['green','reverse'],['wild','wd4'],['wild','wild','', 'red']].map(([color,type,value,chosenColor])=>cardHTML({color,type,value,chosenColor},true,id)).join('')+cardHTML(null,false,id);
      const frame=FRAMES[id],chip=TITLES[id==='sanlian'?'triple':id];
      const badge=`<div class="avatar-wrap"><div class="avatar" style="background-image:url(&quot;${AVATARS[i+1]}&quot;)"></div><div class="frame-ring has fr-${id}" style="--fc:${frame.color}"></div></div>`;
      return `<section class="${id}"><header><b>0${i+1}</b><h2>${SKINS[id].name}</h2><i></i><small>${frame.name}</small>${badge}<span class="title-chip tt-legend tt-ach" style="--tc:${chip.color};--tc2:${chip.color2||'#691c40'}">${chip.text}</span></header><article>${cards}</article></section>`;
    }).join(''));
    const src=fs.readFileSync(path.join(root,'index.html'),'utf8');
    const style=src.match(/<style>([\s\S]*?)<\/style>/)[1].replaceAll('url(assets/','url(../../assets/');
    const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>翡翠牌馆 · 三连福利 · 三期限定</title><style>${style}</style>
<link rel="stylesheet" href="../../assets/skins/edition.css"><link rel="stylesheet" href="../../assets/skins/rewards.css">
<style>html,body{background:#071016;overflow:auto;width:100%;height:100%;display:block;color:#f6d58b;font-family:'Microsoft YaHei',sans-serif}main{width:1000px;transform-origin:0 0;margin:auto;padding:16px}section{padding:12px 34px 29px;background:linear-gradient(115deg,#142844,#0a1524);border:1px solid #997448;border-radius:15px;margin-bottom:13px}.sanlian{background:linear-gradient(115deg,#502036,#1a0f20)}.workshop{background:linear-gradient(115deg,#2c214a,#100f24)}header,article,footer{display:flex;align-items:center;justify-content:space-between}header{gap:20px;height:70px;margin-bottom:12px}header b{font:italic bold 30px Georgia;color:#cfac68}h2{font-size:26px;letter-spacing:3px;margin:0;color:#fff0c9}header i{flex:1;height:1px;background:#bb935657}small{font-size:16px;letter-spacing:2px}header .avatar-wrap{width:46px;height:46px;position:relative}header .avatar{width:46px;height:46px;background-size:cover;border-radius:50%}header .title-chip{font-size:15px;border-radius:8px;padding:5px 12px;color:#fff6de;box-shadow:none;text-shadow:0 1px 3px #1a104c;background:var(--tc2);border:1px solid var(--tc)}footer{padding:0 28px;height:87px;gap:12px;font-size:15px}footer{white-space:nowrap;padding:0 18px;font-size:14px}footer article{width:274px}footer .card{flex:none;zoom:.48}</style>
<main>${sections}<footer>横屏预览</footer></main><script>const foot=document.querySelector('footer');document.querySelectorAll('section article').forEach(el=>{const sample=el.cloneNode(true);sample.children[5].remove();sample.lastElementChild.remove();foot.append(sample)});function fitProof(){document.querySelector('main').style.zoom=Math.min(1,innerWidth/1000)}fitProof();addEventListener('resize',fitProof)</script></html>`;
    const dest=path.join(out,'index.html');fs.writeFileSync(dest,html);await p.goto(pathToFileURL(dest).href);
    await p.waitForTimeout(430);await p.screenshot({path:path.join(out,'preview.png')});
    await p.screenshot({path:path.join(out,'compact.png'),scale:'css'});
    console.log(dest,await p.evaluate(()=>Array.from(document.querySelectorAll('section .card:not(.back)')).map(c=>getComputedStyle(c,'::after').animationName).join(',')));
  }finally{await b.close()}
})();
