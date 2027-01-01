/* Offline artwork for the salon. NODE_PATH as in capture-promo.cjs; node tools/paint-salon.cjs [output folder]. */
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const out = path.resolve(process.argv[2] || path.join(root, 'assets/salon'));

async function paint(sources) {
  const art = {};
  const load = async url => {const img = new Image(); img.src=url; await img.decode(); return img;};
  const [stack,party,london] = await Promise.all(sources.map(load));
  let ctx,canvas,w,h,seed=2739;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const tau=Math.PI*2;
  function start(width,height,k=1.15) {
    w=width; h=height; canvas=document.createElement('canvas');
    canvas.width=Math.round(w*k); canvas.height=Math.round(h*k);
    ctx=canvas.getContext('2d');ctx.scale(k,k);ctx.imageSmoothingQuality='high';ctx.lineJoin='round';
  }
  function save(name,grain=5,q=.9) {
    const d=ctx.getImageData(0,0,canvas.width,canvas.height),a=d.data;
    for(let i=0;i<a.length;i+=4){const v=(rand()-.5)*grain;for(let j=0;j<3;j++)a[i+j]+=v;}
    ctx.putImageData(d,0,0);art[name]=canvas.toDataURL(name.endsWith('png')?'image/png':'image/webp',q).split(',')[1];
  }
  function grad(g,colors){colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g;}
  const linear=(x,y,u,v,...colors)=>grad(ctx.createLinearGradient(x,y,u,v),colors);
  const vertical=(a,b,...colors)=>linear(0,a,0,b,...colors);
  const brass=(x,x2)=>linear(x,0,x2,0,'#683413','#e5ad59','#ffedab','#9d5c23','#593214','#d1933f','#ffdf8a','#7e4817');
  const gold=(y,y2)=>vertical(y,y2,'#fff5bd','#f8ca72','#ba7327','#82461c','#d99842','#ffe698');
  function draw(fill,stroke,l=1){if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=l;ctx.stroke()}}
  function box(x,y,a,b,f,r=0,s,l){ctx.beginPath();ctx.roundRect(x,y,a,b,r);draw(f,s,l)}
  function oval(x,y,a,b,f,s,l){ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,tau);draw(f,s,l)}
  function poly(co,f,s,l){ctx.beginPath();ctx.moveTo(co[0],co[1]);for(let i=2;i<co.length;i+=2)ctx.lineTo(co[i],co[i+1]);if(f)ctx.closePath();draw(f,s,l)}
  function curve(d,f,s,l=1){const p=new Path2D(d);if(f){ctx.fillStyle=f;ctx.fill(p)}if(s){ctx.strokeStyle=s;ctx.lineWidth=l;ctx.stroke(p)}}
  function at(x,y,deg,fn,s=1,sy=s){ctx.save();ctx.translate(x,y);ctx.rotate(deg*Math.PI/180);ctx.scale(s,sy);fn();ctx.restore()}
  function halo(x,y,a,b,c){at(x,y,0,()=>oval(0,0,1,1,grad(ctx.createRadialGradient(0,0,0,0,0,1),[c,'transparent'])),a,b)}
  function spark(x,y,r,c='#fff2b6'){halo(x,y,r*1.8,r*1.8,'#ffbb4299');poly([x-r,y,x-1,y-1,x,y-r*1.3,x+1,y-1,x+r,y,x+1,y+1,x,y+r*1.3,x-1,y+1],c)}
  function motes(x,y,a,b,n){for(let i=0;i<n;i++){const X=x+(rand()-.5)*a,Y=y+(rand()-.5)*b,r=rand()**4*2+.3;oval(X,Y,r,r,'#ffdf9066');if(i%29===0)spark(X,Y,rand()*6+3)}}
  function medallion(x,y,r,squash=1,rot=0){at(x,y,rot,()=>{
    oval(0,5,30,30,brass(-30,30),'#5a2e11',2);oval(0,0,30,30,gold(-30,30),'#ffe090',1.4);
    oval(0,0,25,25,linear(-22,-25,22,20,'#834114','#df8b1e','#ffde69','#ba6c20'),'#854616',2);
    for(let i=0;i<32;i++)at(0,0,i*11.25,()=>box(-.7,21,1.4,3,'#fff2bb'));
    poly([0,-18,14,0,0,18,-14,0],gold(-18,18),'#853c15',2);poly([0,-15,0,0,-11,0],'#fff7be');poly([0,0,11,0,0,15],'#944011');spark(-20,-19,8);
  },r/30,r*squash/30)}
  function card(x,y,ang,s,color,label){at(x,y,ang,()=>{
    ctx.shadowColor='#030900b0';ctx.shadowOffsetY=9;ctx.shadowBlur=13;
    box(-46,-64,92,136,'#976338',11,'#582b14',2);ctx.shadowColor='transparent';
    box(-46,-67,92,136,'#dcc48e',11);box(-46,-69,92,136,linear(-46,-69,46,67,'#fffdeb','#fff9d9','#ba8847'),11,'#fff9d6',1.5);
    box(-41,-64,82,126,linear(-41,-60,40,60,...color),7,'#8e5e3e',1);
    box(-37,-60,74,118,null,5,'#fff3ce99',1);
    at(0,-1,32,()=>{oval(1,3,28,46,'#2b0e1255');oval(0,0,28,46,gold(-46,46),'#fffad7',1);oval(0,0,25,43,'#fff6dc')});
    ctx.textAlign='center';ctx.font='italic 900 57px Georgia';ctx.fillStyle='#42231140';ctx.fillText(label,0,17);ctx.fillStyle=color[1];ctx.fillText(label,0,14);
    for(const a of [0,180])at(0,0,a,()=>{ctx.font='italic bold 20px Georgia';ctx.fillStyle='#fff9db';ctx.fillText(label,-27,-42)});
    box(-45,-68,90,134,linear(-35,-62,45,38,'#ffffff55','#fff0','#fffa8d0a'),10);
  },s)}
  const red=['#ff8663','#dc233b','#780d26'],blue=['#70f4ff','#2169db','#142b73'],yellow=['#fff377','#ed9a11','#a44f09'],green=['#9affa7','#169967','#005040'];
  function fan(x,y,s){at(x,y,0,()=>{
    card(-49,10,-31,.87,green,'2');card(-19,-9,-14,.91,yellow,'5');card(18,-15,6,.96,blue,'3');card(49,-4,23,1,red,'7');spark(31,-74,14);spark(-83,-43,8);
  },s)}
  function star(n,r,R,fill,stroke){const xy=[];for(let i=0;i<n*2;i++){const a=i*Math.PI/n,d=i%2?r:R;xy.push(Math.sin(a)*d,-Math.cos(a)*d)}poly(xy,fill,stroke)}
  function dial(x,y,r,c){at(x,y,0,()=>{
    for(const a of [92,97,111,114])oval(0,0,a,a,null,c,a===97?1.5:.7);
    for(let j=0;j<96;j++)at(0,0,j*3.75,()=>{poly([0,100,0,j%4?104:109],null,c,1);if(j%12===0)poly([0,81,3,92,0,101,-3,92],c)});
  },r/114)}
  function field(x,y,c1,c2,c3,bright){box(0,0,w,h,vertical(0,h,c1,c2,c3));halo(x,y,280,182,bright);
    for(let i=0;i<36;i++)at(x,y,i*10,()=>poly([0,0,-16,-235,16,-235],'#ffedab08'));
    dial(x,y,143,'#ffda8952');motes(x,y,285,224,95);
    for(let i=0;i<3;i++)curve(`M0 ${h-49+i*6} Q${x} ${h+10+i*6} ${w} ${h-66+i*6}`,null,i===1?'#ffdb7660':'#100e1277',i===1?1:3);
    halo(x,h-28,150,26,'#010708e0');}
  function sword(a){at(0,0,a,()=>{
    poly([-10,46,-11,-90,0,-126,11,-90,10,46],linear(-10,0,10,0,'#6891be','#f8fcff','#77b9ef','#326197','#bcfcff'),'#fff6e3',1.4);
    poly([-8,-88,0,-118,0,40,-6,40],'#ebf7ffb0');poly([0,-79,3,30,-3,30],'#165393');
    box(-7,47,14,47,'#1a2547',3,'#d79a48',3);for(let k=0;k<5;k++)poly([-6,56+k*7,6,51+k*7],null,'#b67b33',2);
    poly([-36,36,-29,49,0,55,29,49,36,36,13,40,0,32,-13,40],gold(34,56),'#fff2ac',1.6);
    oval(0,95,10,10,gold(84,103));poly([0,87,6,95,0,102,-6,95],'#2867c9','#ffe3aa');
  })}
  function duel(x,y){at(x,y,0,()=>{
    sword(-45);sword(45);
    for(let i of [1,-1])at(0,0,0,()=>{for(let j=0;j<4;j++)poly([28,-28+j*15,89-j*10,-48+j*20,77-j*10,-27+j*18,28,-4+j*13],gold(-42+j*17,-12+j*17),'#542e10',2)},i,1);
    const shield='M0 -63 Q23 -44 61 -39 L54 9 Q46 50 0 77 Q-46 50 -54 9 L-61 -39 Q-23 -44 0 -63Z';
    curve(shield,brass(-56,58),'#482b1a',3);curve(shield,null,'#ffefb9',1.3);
    at(0,0,0,()=>curve(shield,linear(-43,-52,38,56,'#539fec','#124890','#071532','#153973'),'#42200a',3),.87);
    at(0,0,0,()=>curve(shield,null,'#ffdd8b',1.7),.76);
    poly([0,-45,0,54,-36,17,-43,-26],'#b8edff21');
    ctx.textAlign='center';ctx.font='bold italic 52px Georgia';ctx.fillStyle='#040f21';ctx.fillText('VS',-3,22);ctx.fillStyle=gold(-19,18);ctx.fillText('VS',-3,18);
    at(0,-54,0,()=>star(4,5,14,'#b4f9ff','#fccc80'));spark(-89,-89,13);spark(61,-39,12);spark(4,67,6);
  })}
  function shade(x,c){box(0,0,w,h,linear(x,0,w-66,0,c,c+'ee',c+'00'));}
  start(584,258);field(463,120,'#116d59','#134631','#071e18','#ffc747a6');
  medallion(389,202,20,.47);medallion(387,196,20,.47);medallion(540,56,19,.64,26);fan(452,134,1.04);medallion(514,212,22,.54,-16);motes(468,146,206,202,19);
  shade(119,'#083c2c');save('classic.webp');
  start(584,258);field(472,125,'#183968','#122447','#080e21','#509ffcdd');halo(467,132,130,124,'#60dafeaa');duel(468,130);shade(112,'#0c203b');save('duel.webp');
  start(423,172);ctx.drawImage(stack,54,43,881,483,124,-1,311,173);shade(252,'#0c3629');save('modes.webp');
  start(800,172);ctx.drawImage(london,0,11,955,463,402,-1,406,197);box(0,0,800,172,linear(404,0,545,0,'#102339','#10233900'));save('events.webp');
  start(410,132);ctx.drawImage(party,373,80,629,443,225,-3,189,133);box(0,0,410,132,linear(229,0,333,0,'#5a2034','#5a2034d9','#5a203426'));save('gift.webp');
  start(410,132);box(0,0,w,h,'#3a210f');halo(343,50,145,124,'#e4982cdb');motes(338,58,142,104,43);
  at(332,70,-8,()=>{
    box(-50,-43,100,42,vertical(-43,0,'#b8531f','#692011','#270b09'),12,'#4c280c',6);box(-50,-44,100,42,null,12,gold(-46,0),4);
    box(-44,-36,88,36,'#360d0c',10,'#f29527',2);halo(0,-8,79,48,'#ffe04df2');
    for(let i=0;i<13;i++)medallion(rand()*74-37,-rand()*16,11,.72,rand()*120);
    box(-51,-3,102,45,vertical(-4,42,'#b35319','#862812','#4a1d12'),5,'#5a220b',4);for(let i=0;i<5;i++)box(-48,i*8+3,96,1,'#4c210f');
    for(const x of [-50,-35,26,41])box(x,0,10,40,brass(x,x+10));for(const y of [-5,35])box(-52,y,104,8,gold(y,y+9),2);
    box(-12,-3,24,28,gold(-3,25),4,'#713510',1.5);poly([0,1,9,10,0,20,-9,10],'#0d734f','#fffaad',1.5);spark(-24,-21,16);spark(20,-5,8);
  });medallion(376,106,15,.46);medallion(283,98,15,.79,-35);save('shop.webp');
  start(410,132);box(0,0,w,h,'#192c2c');halo(342,62,146,120,'#b69d6099');motes(335,62,131,103,21);
  at(325,64,11,()=>{
    box(-38,-47,76,98,'#522a12',4,gold(-47,51),2);box(-36,-45,72,94,'#c59054',3);box(-33,-44,68,89,linear(-33,-44,35,45,'#ffe7ac','#faeabe','#b77736'),3);
    box(-28,-40,58,79,null,1,'#8f5731',1);for(let i=0;i<7;i++)box(-20,-29+i*7,i%3?40:30,1.5,'#995725b0');
    oval(-12,28,14,14,'#9c2123','#510e17',2);oval(-12,28,10,10,'#a9222a','#ff795a');at(-12,28,0,()=>star(4,3,8,'#fdcb86'));
  });curve('M323 96 Q356 15 395 10 Q388 34 375 44 L386 40 Q369 72 338 78Z',gold(12,78),'#ffec9e');curve('M319 104 Q361 44 394 11',null,'#734c25',2);curve('M319 102 Q361 42 394 9',null,'#fff2be',1.5);spark(376,29,8);save('journal.webp');
  // The lit velvet niche, brass inlays and contact shadows are flattened here, not animated on the client.
  start(420,554);box(0,0,w,h,'#081f1b');halo(210,205,246,318,'#237760');
  const arch='M20 414 V145 Q20 107 53 98 V68 H91 Q210 -20 329 68 H367 V98 Q400 107 400 145 V414';
  for(const [l,c] of [[14,'#040f0ec0'],[10,brass(0,420)],[8,'#152a21'],[2,'#d7ad62']])curve(arch,null,c,l);
  ctx.save();ctx.clip(new Path2D(arch));for(let i=0;i<68;i++)at(210,271,i*360/68,()=>poly([0,0,-12,-298,12,-298],'#fff6ac08'));
  dial(210,263,167,'#eaca794d');halo(210,197,170,249,'#ffc24d52');motes(210,267,365,280,88);ctx.restore();
  for(const dir of [1,-1])at(210,0,0,()=>{
    for(let i=0;i<3;i++)poly([134+i*10,50,168+i*9,50,168+i*9,86],null,'#d6ab615c',1);
    poly([72,94,126,94,140,80],null,'#f8cf7c',1);poly([74,99,130,99,146,83],null,'#f8cf7c88',1);
    poly([82,118,124,118,139,129],null,'#b78c4a',1);
    for(let j=0;j<3;j++)poly([174-j*5,142+j*12,174-j*5,355-j*12],null,'#f9cf8066');
    for(const [x,y] of [[171,135],[171,366],[147,84],[76,118]])poly([x,y-6,x+3,y,x,y+6,x-3,y],gold(y-6,y+6));
  },dir,1);
  halo(210,451,208,53,'#000d');box(22,401,376,42,brass(22,396));oval(210,443,188,25,brass(22,398));
  box(24,404,372,33,linear(20,0,390,0,'#17100a','#6b3216','#351607','#6c3619','#190f0b'));oval(210,436,186,24,linear(20,0,390,0,'#150d08','#653114','#351607','#6c3619','#190f0b'));
  for(let i=0;i<58;i++)oval(210,405+rand()*30,186,24,null,'#db8c3614',.6);
  oval(210,408,190,30,brass(20,400),'#ffda88',1);oval(210,402,190,30,gold(372,432),'#fdd288');oval(210,402,182,26,'#1d261a');oval(210,402,178,24,'#17543c','#d09c55',1.6);halo(210,399,163,21,'#000f');
  for(let i=-6;i<=6;i++){let x=210+i*24,y=446-i*i*.22;poly([x-4,y,x,y-3,x+4,y,x,y+3],gold(y-3,y+3))}
  spark(80,424,12);spark(355,105,9);spark(65,165,7);spark(343,330,5);
  save('cabinet.webp',5,.91);
  // Victory crest with paired laurel branches and inset enamel stone.
  start(360,130,1.5);ctx.translate(180,65);
  for (const side of [1,-1]) at(0,0,0,()=>{
    curve('M35 43 Q114 44 151 -39',null,gold(-39,44),2);
    for(let j=0;j<8;j++){
      const t=j/8,x=35+158*t-42*t*t,y=43+2*t-84*t*t;
      at(x,y,-55*t,()=>{
        curve('M0 0 Q8 -16 22 -14 Q15 0 0 0Z',gold(-15,1));
        curve('M4 3 Q13 14 26 6 Q14 1 4 3Z',gold(1,11));
      });
    }
    spark(107,-25,6);spark(76,-32,3);
  },side,1);
  poly([-38,19,-51,-24,-23,-4,0,-36,23,-4,51,-24,38,19],gold(-36,22),'#ffefa3',2);
  for(const x of [-51,0,51])oval(x,x?-26:-39,5,5,'#edba61','#ffeba5');
  box(-39,22,78,9,brass(-40,40),4,'#ffeb9b');
  poly([0,-20,13,1,0,17,-13,1],'#0c5036','#ffeca9',2);poly([0,-15,0,0,-9,0],'#85ffd2');spark(0,-41,13);
  save('laurel.webp',0,.92);
  start(512,512,1);field(256,256,'#147256','#103e32','#041912','#d59c52');dial(256,256,235,'#fbe3a1a8');fan(243,267,2.04);medallion(366,383,54,.86,-12);spark(195,99,22);save('icon-512.png',0);
  return art;
}
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try {
    const p=await browser.newPage();
    const sources=['events/stack.webp','events/sanlian.webp','skins/clock-banner.webp'].map(name=>
      'data:image/webp;base64,'+fs.readFileSync(path.join(root,'assets',name)).toString('base64'));
    const images=await p.evaluate(paint,sources);
    fs.mkdirSync(out,{recursive:true});
    for(const [file,data] of Object.entries(images)) {
      const bytes=Buffer.from(data,'base64');
      fs.writeFileSync(path.join(file.endsWith('png') && !process.argv[2] ? path.dirname(out) : out,file),bytes);console.log(file,bytes.length);
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
