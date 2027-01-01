/* Standalone Toy artwork. node tools/paint-brand.cjs [preview directory] */
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright-core');
const root = path.resolve(__dirname, '..');

async function paint({sources,pixel,mythFont}) {
  const art = {}, images = {};
  await Promise.all(Object.entries(sources).map(async ([id,src]) => {
    const im = new Image(); im.src=src; await im.decode(); images[id]=im;
  }));
  const font = new FontFace('Arcade',`url(${pixel})`); document.fonts.add(await font.load());
  let c,g,w,h,scale,seed;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  function begin(width,height,k=2){
    seed=2744;w=width;h=height;scale=k;c=document.createElement('canvas');c.width=w*k;c.height=h*k;
    g=c.getContext('2d',{alpha:false});g.scale(k,k);g.lineJoin='round';g.imageSmoothingQuality='high';
  }
  function save(file){
    const out=document.createElement('canvas');out.width=w;out.height=h;
    const ctx=out.getContext('2d',{alpha:false});ctx.imageSmoothingQuality='high';ctx.drawImage(c,0,0,w,h);
    art[file]=out.toDataURL().split(',')[1];return out;
  }
  function grad(v,cols){cols.forEach((s,i)=>v.addColorStop(i/(cols.length-1),s));return v}
  const lin=(x,y,X,Y,...s)=>grad(g.createLinearGradient(x,y,X,Y),s);
  const gold=(a,b)=>lin(0,a,0,b,'#fffbd6','#ffe599','#f6b646','#ab5819','#f8be56','#ffeeab');
  const foil=(x,y)=>lin(x,0,y,0,'#7b3511','#ffce62','#fff3ae','#c77926','#6b2e11','#ffdf89','#fff5bf','#b2631e');
  function at(x,y,a,fn,s=1,sy=s){g.save();g.translate(x,y);g.rotate(a*Math.PI/180);g.scale(s,sy);fn();g.restore()}
  function paintPath(p,f,s,l=1){if(f){g.fillStyle=f;g.fill(p)}if(s){g.strokeStyle=s;g.lineWidth=l;g.stroke(p)}}
  const path=(d,...styles)=>paintPath(new Path2D(d),...styles);
  function box(x,y,a,b,r,...style){const p=new Path2D();p.roundRect(x,y,a,b,r);paintPath(p,...style);return p}
  function oval(x,y,a,b,...style){const p=new Path2D();p.ellipse(x,y,a,b,0,0,Math.PI*2);paintPath(p,...style)}
  function glow(x,y,a,b,col){at(x,y,0,()=>oval(0,0,1,1,grad(g.createRadialGradient(0,0,0,0,0,1),[col,col.slice(0,7)+'00'])),a,b)}
  function shine(x,y,r){at(x,y,0,()=>{
    g.globalCompositeOperation='lighter';glow(0,0,2,2,'#ff99397a');glow(0,0,1,.17,'#fff297a8');
    path('M-1 0 Q-.065 -.03 0 -1.35 Q.065 -.03 1 0 Q.065 .03 0 1.35 Q-.065 .03 -1 0','#fffce7');
  },r)}
  function gem(x,y,r,red=false){at(x,y,0,()=>{
    path('M0 -1 L.8 0 0 1 -.8 0Z',red?'#b20d29':'#008866','#602d12',.28);
    path('M0 -1 L.8 0 0 1 -.8 0Z',null,'#ffea99',.14);
    path('M0 -.83 V0 H-.64Z',red?'#ffeb96':'#beffed');path('M0 .83 V0 H.64Z',red?'#67031a':'#003836');
    path('M0 -.83 V0 H.64Z',red?'#fe594a':'#1effbb');
  },r)}
  function field(icon){
    const x=w/2,y=h*.59;
    box(0,0,w,h,0,lin(0,0,0,h,'#011f1c','#056448','#012d26','#031414'));
    glow(x,y,w*.67,h*.75,'#20db87bb');glow(x,y,w*.38,h*.42,'#eaff959c');
    for(let i=0;i<60;i++)at(x,y,i*6,()=>path('M0 0 L-39 -1200 H39Z',lin(0,0,0,-790,'#f2ffb445','#caffde0c','#faffd800')));
    const R=icon?234:578;
    at(x,icon?250:593,0,()=>{
      for(const r of [R,R-6,R-38,R-43])oval(0,0,r,r,null,'#ffda8c66',r===R-6?2:1);
      for(let j=0;j<144;j++)at(0,0,j*2.5,()=>box(-1,R-32,2,j%6?8:21,0,'#ffda8c77'));
    });
    if(icon)return;
    for(let side of [-1,1])at(x,0,0,()=>{
      const W=x-22;
      path(`M0 0 H${x} V1080 H0Z`,lin(400,0,x,0,'#00191400','#00150aa8'));
      for(let j=0;j<8;j++)path(`M${x-j*10} 0 Q${x-60-j*16} 320 50 760`,null,'#9ad49e18',1.5);
      for(const Y of [22,1058])at(W,Y,Y===22?0:0,()=>{
        path(`M-${W} 0 H-58 L0 58 V517`,null,'#e5b665aa',2);
        path('M-350 10 H-95 L-10 95 V385 M-200 16 H-114 L-16 114 V200',null,'#e5b66566',1.3);
        path('M0 0 H-39 L0 39Z',gold(0,38));gem(-43,43,14);
      },1,Y===22?1:-1);
      for(let j=0;j<5;j++){
        const a=j*7;
        path(`M${x+60} ${323+a} Q${x-120} ${750+a} -55 ${865+a}`,null,lin(70,0,x,0,'#fff28100','#ffb930b0','#fff078','#ffda5311'),j===1?6:1.6);
      }
      for(let i=0;i<300;i++){
        const X=rand()*x,Y=rand()*860+40;
        oval(X,Y,.5+rand()**5*2.8,.5+rand()*1.7,'#ffdf9277');
      }
      for(let j=0;j<18;j++){
        const X=370+rand()*(x-395),Y=245+rand()*635;
        at(X,Y,rand()*150,()=>path('M-4 -12 L6 -10 4 12 -5 9Z',gold(-12,12)),.3+rand());
      }
    },side,1);
  }
  // Draw the front card at poster resolution so the crown and shield stay sharp in the icon.
  function royal(icon){
    box(-53,-78,106,156,10,lin(-38,-78,25,78,'#ff7458','#f01732','#bb0929','#720927'));
    for(let i=0;i<24;i++)at(0,0,i*15,()=>path('M0 0 L-7 -100 H7Z','#fff8ad1b'));
    for(let j=0;j<2;j++)box(-50+j*3,-75+j*3,100-j*6,150-j*6,9-j*2,null,j?'#ffefac':gold(-75,75),j?.65:1.8);
    for(let side of [-1,1])at(0,0,0,()=>{
      for(let i=0;i<5;i++)at(-i*1.35,i*9,0,()=>path('M26 -22 L48 -37 43 -23 25 -10Z',gold(-37,-12),'#6b270f',1));
    },side,1);
    const shield='M0 -37 L37 -25 33 19 0 46 -33 19 -37 -25Z';
    path(shield,gold(-36,46),'#61250a',1.8);
    at(0,1,0,()=>{path(shield,lin(0,-35,0,43,'#c9072b','#830326','#370716'),'#fff5b6',1.4);path('M0 -36 L-36 -24 -32 19 0 -9Z','#ff8e7029')},.855);
    path('M-21 -37 L-28 -61 -11 -52 0 -70 11 -52 28 -61 21 -37Z',gold(-70,-34),'#722908',1.3);
    path('M-26 -59 L-11 -50 0 -68 11 -50 26 -59 19 -44 -19 -44Z',lin(0,-68,0,-44,'#ffe379','#fff9c1','#ffcc61'));
    box(-22,-40,44,5,2,foil(-22,22),'#72320f',.9);gem(0,-51,8);gem(0,46,9);
    for(let a of [-1,1]){shine(a*27,-60,6);shine(a*10,61,3)}shine(0,61,5);
    at(0,0,0,()=>{
      const seven='M-20 -22 H22 L21 -13 Q7 4 3 25 H-14 Q-9 6 9 -12 H-13 L-16 -6 H-23Z';
      at(0,2,0,()=>path(seven,'#4b100b','#5b130a',2));
      path(seven,lin(0,-21,0,25,'#fff9cf','#fffdeb','#ffcd5b'),'#ffffe2',.75);
    },icon?1.17:1.05);
  }
  function card(id,x,y,rot,width,slot,label,icon=false){at(x,y,rot,()=>{
    g.shadowColor='#000e';g.shadowOffsetY=scale*(icon?9:19);g.shadowBlur=scale*(icon?11:24);
    box(-54,-77,108,159,11,'#30160e','#6e3911',1.6);g.shadowColor='transparent';
    box(-54,-77,108,158,11,foil(-54,54));
    box(-54,-79,108,158,11,gold(-79,79),'#fff3bf',.9);
    g.save();g.clip(box(-52,-77,104,154,9,'#260f0a'));
    if(id==='royal')royal(icon);
    else if(icon){
      const colors=[[],['#fffa9c','#ffb416','#b44200'],['#48ffbc','#00ac63','#004233'],['#9bfeff','#009cff','#0931a3']][slot];
      box(-53,-78,106,156,9,lin(-35,-78,30,70,...colors));box(-47,-72,94,144,6,null,'#fff0a7',1.3);
      at(0,0,28,()=>oval(0,0,30,54,'#fff3cd',gold(-60,55),4));
    }else{
      if(id==='clock')g.drawImage(images.clock,-53,-78,106,156);
      else g.drawImage(images[id],slot*212,0,212,312,-53,-78,106,156);
      if(id==='wasteland')g.drawImage(images.rotor,-40,-40,80,80);
      g.textAlign='center';g.textBaseline='middle';
      g.font=id==='arcade'?'29px Arcade':id==='clock'?'900 27px Myth':'italic 900 36px Georgia';
      g.fillStyle=id==='clock'?'#451c09':id==='wasteland'?'#ffe199':'#f1ffff';
      g.shadowColor=id==='arcade'?'#ff1889':'#04102288';g.shadowOffsetY=3;g.fillText(label,0,id==='arcade'?-2:0,53);g.shadowColor='transparent';
    }
    if(!icon || id!=='royal')for(let a of [0,180])at(0,0,a,()=>{
      const b=icon?1.12:.92;
      at(-36,-59,0,()=>{if(!icon)box(-13,-14,26,28,4,'#091c25ea','#ffefaf',.7);
        g.fillStyle=icon?'#092c34':'#fffbe6';g.font='italic 900 '+(icon?21:17)+'px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillText(label,0,0,21);
      },b);
    });
    box(-54,-79,108,158,10,lin(-50,-70,50,74,'#fff9cd36','#fff7ae00','#fffbd300','#ffaa1824'));
    g.restore();box(-52,-77,104,154,9,null,'#fff1bd',.75);
  },width/108)}
  function logo(){
    at(w/2,62,0,()=>{
      g.transform(1,0,-.21,1,18,0);
      const word=new Path2D('M-275 0 H-215 V115 Q-215 139 -186 139 Q-157 139 -157 115 V0 H-97 V115 Q-97 184 -186 184 Q-275 184 -275 115Z M-77 0 H-19 L47 99 V0 H100 V180 H45 L-23 80 V180 H-77Z M211 -4 C274 -4 307 26 307 90 C307 151 274 184 211 184 C149 184 117 151 117 90 C117 26 149 -4 211 -4Z M211 40 C185 40 178 56 178 90 C178 125 187 140 211 140 C235 140 246 125 246 90 C246 56 235 40 211 40Z');
      g.translate(-16,0);g.shadowColor='#001714';g.shadowOffsetY=24;g.shadowBlur=34;
      paintPath(word,'#421c0a','#091b14',14);g.shadowColor='transparent';
      for(let j=12;j>0;j--)at(0,j,0,()=>paintPath(word,'#6c310d','#713913',6));
      paintPath(word,lin(0,0,0,181,'#fffde0','#ffe594','#f1ac42','#ffcf61','#fff5ad'),'#fff2ae',5);
      paintPath(word,null,'#9a5111',1.6);
      g.save();g.clip(word);path('M-290 -15 H330 V22 Q-35 142 -295 80Z','#fffbe643');g.restore();
    },1.22,1.04);
    for(let side of [-1,1])at(w/2,0,0,()=>{
      for(let j=0;j<4;j++)at(410+j*4,131+j*22,0,()=>path(`M0 0 L${169-j*35} -31 L${145-j*35} -10 L0 12Z`,gold(-28,14)));
      path('M214 332 H462 M258 324 H390 M258 340 H390',null,foil(212,455),2);gem(234,332,12);
    },side,1);
    shine(w/2-272,62,33);shine(w/2+324,201,20);
    g.textAlign='center';g.textBaseline='middle';g.font='900 82px "Noto Sans SC", "Microsoft YaHei"';
    [...'翡翠牌馆'].forEach((v,j)=>{const x=w/2+(j-1.5)*96;g.fillStyle='#102616';g.fillText(v,x,341);g.fillStyle=lin(0,290,0,372,'#fff5bf','#ffe990','#f7bb52');g.fillText(v,x,335)});
  }
  function poster(wide){
    begin(wide?1920:1440,1080);field(false);logo();
    const x=w/2,k=wide?1.19:1;
    glow(x,871,700,97,'#00120fcc');
    card('arcade',x-432*k,698,-25,252,2,'2');card('clock',x+432*k,698,25,252,0,'+4');
    card('glacier',x-230*k,649,-13,287,3,'+2');card('wasteland',x+230*k,649,13,287,1,'5');
    card('royal',x,643,0,326,0,'7');
    shine(x-157,451,30);shine(x+145,838,16);shine(x+411*k,467,19);shine(x-503*k,726,17);
    for(const side of [-1,1])at(x,0,0,()=>{path(`M16 931 H${x-115} M485 978 H${x-107}`,null,foil(0,x),1.8);gem(0,931,12);gem(485,978,10)},side,1);
    g.font='bold 45px "Microsoft YaHei"';g.textBaseline='middle';g.textAlign='center';g.fillStyle='#fff1c0';
    ['好友联机','排位对战','技能决斗'].forEach((t,i)=>{for(let j=0;j<4;j++)g.fillText(t[j],x+(i-1)*304+(j-1.5)*53,981)});
    gem(x-152,978,12);gem(x+152,978,12);
    return save(wide?'uno-jade-cover.png':'cover.png');
  }
  document.fonts.add(await new FontFace('Myth',`url(${mythFont})`).load());
  const square=poster(false);poster(true);
  begin(512,512,3);field(true);
  card('base',137,270,-34,181,2,'2',true);card('base',201,245,-18,199,1,'5',true);card('base',260,234,-4,217,3,'3',true);
  card('royal',325,267,15,252,0,'7',true);shine(213,80,22);shine(401,392,17);shine(52,166,11);
  const icon=save('icon-512.png');
  begin(680,320,1);box(0,0,w,h,0,'#17231d');g.drawImage(square,10,10,400,300);for(const [n,x,y] of [[192,448,12],[64,450,231],[32,551,247],[16,616,255]])g.drawImage(icon,x,y,n,n);
  save('brand-preview.png');return art;
}
(async()=>{
  const data=(name,mime='image/webp')=>'data:'+mime+';base64,'+fs.readFileSync(path.join(root,'assets',name)).toString('base64');
  const sources={arcade:data('skins/arcade-set.webp'),glacier:data('skins/glacier-set.webp'),wasteland:data('skins/wasteland-set.webp'),rotor:data('skins/wasteland-rotor.webp'),clock:data('skins/clock-card-wild.webp')};
  const pixel=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/font-family:"UNO Pixel";src:url\((data:[^)]+)\)/)[1];
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const page=await browser.newPage();
    const images=await page.evaluate(paint,{sources,pixel,mythFont:data('fonts/cinzel-decorative-900.woff2','font/woff2')});
    for(const [name,bytes] of Object.entries(images)){
      const folder=process.argv[2]||path.join(root,name==='brand-preview.png'?'release':name==='uno-jade-cover.png'?'promo':'assets');
      fs.mkdirSync(folder,{recursive:true});const target=path.join(folder,name);fs.writeFileSync(target,Buffer.from(bytes,'base64'));console.log(target,fs.statSync(target).size);
    }
  }finally{await browser.close()}
})();
