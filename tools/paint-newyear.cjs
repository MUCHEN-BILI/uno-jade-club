// 元日金笺. Offline foil dies, envelope stock and firework. Year marks only, never gameplay values.
const fs = require('node:fs'), path = require('node:path');
const {chromium} = require('playwright-core');
function engrave(){
  let canvas,g,seed=2027;
  const art={},tau=Math.PI*2,rand=()=> (seed=seed*16807%2147483647)/2147483647;
  function begin(w,h,k=4){canvas=document.createElement('canvas');canvas.width=w*k;canvas.height=h*k;g=canvas.getContext('2d');g.scale(k,k);g.lineCap=g.lineJoin='round'}
  function save(key,q=.95){art[key]=canvas.toDataURL('image/webp',q).split(',')[1]}
  function at(x,y,a,fn,s=1,t=s){g.save();g.translate(x,y);g.rotate(a);g.scale(s,t);fn();g.restore()}
  function gradient(p,colors){colors.forEach((c,i)=>p.addColorStop(i/(colors.length-1),c));return p}
  const lin=(x,y,X,Y,...colors)=>gradient(g.createLinearGradient(x,y,X,Y),colors);
  const foil=(x,y,X,Y)=>lin(x,y,X,Y,'#a75312','#ffca53','#fff7ba','#e9a536','#aa500d','#ffcc69','#fff5b2','#c8791d','#ffdf80');
  function draw(p,f,s,l=1){if(f){g.fillStyle=f;g.fill(p,'evenodd')}if(s){g.strokeStyle=s;g.lineWidth=l;g.stroke(p)}return p}
  const d=(v,...args)=>draw(new Path2D(v),...args);
  function dot(x,y,r,...args){const p=new Path2D();p.arc(x,y,r,0,tau);draw(p,...args)}
  function box(x,y,w,h,r,...args){const p=new Path2D();p.roundRect(x,y,w,h,r);return draw(p,...args)}
  function glow(x,y,r,c){dot(x,y,r,gradient(g.createRadialGradient(x,y,0,x,y,r),[c,c.slice(0,7)+'00']))}
  function spark(x,y,r){at(x,y,0,()=>{glow(0,0,2,'#ffc241b2');d('M-1 0Q-.09 -.08 0 -1.46Q.09 -.08 1 0Q.09 .08 0 1.46Q-.09 .08 -1 0','#fffbd7')},r)}
  function firework(x,y,r,n){at(x,y,0,()=>{
    glow(0,0,r*.72,'#ff9c2999');
    for(let j=0;j<n;j++)at(0,0,tau*j/n+rand()*.06,()=>{
      const len=(.62+rand()*.38)*r,k=rand()*2-1;
      d(`M0 -2 Q0 ${-len*.68} ${k} ${-len*.86}`,null,lin(0,0,0,-len,'#ffdf6700','#ffcd54','#fff6c38a'),.2+rand()*.48);
      dot(k,-len,.23+rand()*.58,'#fff3ac');dot(k,-len-2,.25,'#ffb238');
      if(j%10===0)spark(k,-len,1+rand());
    });spark(0,0,3.8);
  })}
  // Hand-cut numerals on a 30 x 40 grid. The zero carries the little eight-point seal.
  const two='M1 14 C0 4 7 0 16 0 C26 0 31 6 29 14 C27 22 16 24 7 32 Q23 34 28 28 L30 28 L27 40 Q15 37 0 40 L0 37 C6 25 20 20 20 10 Q20 2 13 3 Q6 4 8 10 L11 12 L6 18Z';
  const zero='M15 0 C35 0 35 40 15 40 C-5 40 -5 0 15 0 Z M15 3 C6 3 8 37 15 37 C24 37 22 3 15 3Z';
  const seven='M1 1 C9 -2 20 4 29 0 L30 3 C22 16 16 28 17 39 L6 40 C7 31 12 22 24 9 Q7 5 2 14 L0 14Z';
  function numeral(v,large){
    const p=new Path2D(v);
    at(.4,2,0,()=>draw(p,'#57100b','#500810',1.7));
    draw(p,lin(1,0,14,41,'#fff9b7','#ffd05a','#d17d18','#fff2a8','#ffca4b','#c06610'),'#fff1a6',.82);
    if(!large)return;
    g.save();g.clip(p,'evenodd');
    d('M-3 0H36V6L-3 26Z','#fffae543');
    for(let j=0;j<850;j++)dot(rand()*31,rand()*41,rand()*.45,j%2?'#fffbcb85':'#9b410e42');
    g.restore();
    if(v===zero)spark(15,20,4);
  }
  begin(78,100,5);
  for(const [v,x,y] of [[two,6,5],[zero,42,5],[two,6,54],[seven,42,54]])at(x,y,0,()=>numeral(v,true));
  d('M6 50H30 M48 50H72 M39 10V40 M39 60V90',null,foil(0,0,74,93),.65);
  d('M32 50L39 46 46 50 39 54Z','#00705c','#ffdf83',1);spark(39,50,2.6);spark(8,10,3);spark(65,55,3.6);save('seal');
  begin(60,21,5);[two,zero,two,seven].forEach((v,j)=>at(1+j*14.8,1,0,()=>numeral(v,false),.445));save('date');
  const lacquers=[['#72051c','#df132a','#ff5140'],['#8e4200','#eca011','#ffe472'],['#0a225e','#185bd1','#33b8ff'],['#003d30','#008756','#43df9b'],['#09071a','#28152f','#6d2852'],['#490416','#aa091d','#f53921']];
  // Scalloped paper, engraved envelope folds and a gilt key border.
  function paper(i){
    seed=2027;const [deep,mid,light]=lacquers[i];
    box(0,0,106,156,0,lin(15,0,76,161,deep,mid,light,mid,deep));
    for(let j=0;j<22;j++)for(let k=-1;k<8;k++)at(k*16+(j%2)*8,j*8,0,()=>{
      for(let r of [2,4,6,8])d(`M-${r} 0A${r} ${r} 0 0 1 ${r} 0`,null,'#ffe7a544',.45);
    });
    for(let j=0;j<2100;j++)dot(rand()*106,rand()*156,rand()*.58,j%2?'#ffdb952b':'#3d0a1640');
    for(const side of [-1,1])at(53,0,0,()=>{
      d('M0 135 L54 85 V156 H0Z',lin(14,114,48,155,deep,mid,deep));
      d('M0 139L53 88 M0 142L53 91',null,foil(4,124,50,104),.72);
      d('M0 46 L53 6 V0 H0Z',lin(25,0,20,52,deep,mid,deep));
      d('M0 45L53 5 M0 42L53 2',null,foil(0,0,53,32),1);
    },side,1);
    if(i===5){
      d('M53 10 L94 34 V122 L53 147 12 122 V34Z',lin(0,22,85,127,'#5b0317','#b1121c','#6a0214'),foil(8,0,98,144),1.45);
      d('M53 14 L91 36 V120 L53 143 15 120 V36Z',null,'#ffd573b0',.55);
      firework(53,15,12,22);firework(53,141,12,22);
    }else{
      firework(88,40,18,26);firework(22,120,16,20);
      for(const side of [-1,1])at(53,78,0,()=>{
        d('M28 -39 L42 -30 V23 L23 40 31 13Z',deep+'77',foil(28,-33,40,28),.8);
        for(let j=0;j<4;j++)at(0,8*j,0,()=>d('M35 -18 L39 -14 35 -10',null,'#ffe787',.75));
      },side,1);
    }
    for(let j=0;j<88;j++)at(rand()*104,rand()*156,rand()*tau,()=>box(0,0,rand()*1.35,rand()*2.5,0,'#ffda7ba8'));
    box(1.5,1.5,103,153,10,null,foil(2,2,100,129),3);
    box(3.6,3.6,98.8,148.8,8,null,'#4a160f',1.1);
    box(5,5,96,146,7,null,foil(15,0,60,150),.8);
    for(let a of [0,Math.PI])at(53,78,a,()=>{
      d('M24 -70H45V-48H41V-65H30V-60H36V-65 M16 -70H20',null,'#ffe598',1.25);
      d('M39 -47L43 -41 47 -47 43 -53Z','#00634b','#ffda7a',.8);spark(43,-47,2.3);
    });
  }
  begin(636,156,3);for(let i=0;i<6;i++)at(i*106,0,0,()=>{g.clip(box(0,0,106,156,0));paper(i)});save('ground',.9);
  begin(44,44);firework(22,22,19,30);save('bloom');
  begin(100,100);at(50,50,0,()=>{
    dot(0,0,39,null,foil(-40,-16,35,36),8);dot(0,0,39,null,'#9f0d1d',5.3);
    for(let i=0;i<48;i++)at(0,0,i*tau/48,()=>d('M-2 -39L0 -41 2 -39 0 -37Z',i%3?'#fece67':'#004438','#ffeeb7',.38));
    firework(-29,-29,14,24);firework(32,-23,11,20);
    d('M-28 30L-17 35H17L28 30 24 45 18 42 14 48H-14L-18 42 -24 45Z','#a2081a',foil(-28,0,25,0),1.1);
    [two,zero,two,seven].forEach((v,j)=>at(-14.6+j*7.55,36,0,()=>numeral(v,false),.227));
  });save('ring');return art;
}
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const page=await browser.newPage(),assets=await page.evaluate(engrave);
    const dest=path.resolve(process.argv[2]||path.join(__dirname,'../assets/skins'));
    fs.mkdirSync(dest,{recursive:true});
    for(const [id,base64] of Object.entries(assets))fs.writeFileSync(path.join(dest,'newyear-'+id+'.webp'),Buffer.from(base64,'base64'));
  }finally{await browser.close()}
})();
