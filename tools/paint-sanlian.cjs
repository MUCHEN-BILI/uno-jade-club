// Offline enamel and foil layers for the founding triple reward. No labels are baked in.
const fs=require('node:fs'), path=require('node:path');
const {chromium}=require('playwright-core');
function paint(){
  let c,g,seed=17;
  const layers={},tau=2*Math.PI,rand=()=> (seed=seed*16807%2147483647)/2147483647;
  function begin(w,h,k=3){c=document.createElement('canvas');c.width=w*k;c.height=h*k;g=c.getContext('2d');g.scale(k,k);g.lineCap=g.lineJoin='round'}
  function save(name){layers['sanlian-'+name]=c.toDataURL('image/webp',.94).split(',')[1]}
  function at(x,y,a,fn,s=1,t=s){g.save();g.translate(x,y);g.rotate(a);g.scale(s,t);fn();g.restore()}
  function grad(x,y,u,v,...colors){const p=g.createLinearGradient(x,y,u,v);colors.forEach((z,i)=>p.addColorStop(i/(colors.length-1),z));return p}
  const foil=(a,b)=>grad(a,0,b,0,'#814026','#ffc687','#fffbda','#d27651','#ffdead','#fff9db','#af5438','#f4ae78','#fff1b7');
  const rose=(a,b)=>grad(0,a,0,b,'#fffbd5','#ffc391','#9d4b34','#ffd599','#fff4d1','#c47b49','#8e3428');
  const pearl=(a,b)=>grad(0,a,0,b,'#fffbee','#ffd3e1','#fff9f2','#f49aba','#fff4db');
  const pink=(a,b)=>grad(0,a,0,b,'#ffb4cc','#fb7299','#bd2f60','#881645');
  function shape(p,f,s,w=1){if(f){g.fillStyle=f;g.fill(p)}if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke(p)}}
  function path(d,...args){shape(new Path2D(d),...args)}
  function disc(x,y,r,...args){let p=new Path2D();p.arc(x,y,r,0,tau);shape(p,...args)}
  function box(x,y,w,h,r,...args){let p=new Path2D();p.roundRect(x,y,w,h,r);shape(p,...args);return p}
  function glow(x,y,r,color){let p=g.createRadialGradient(x,y,0,x,y,r);p.addColorStop(0,color);p.addColorStop(1,color.slice(0,7)+'00');disc(x,y,r,p)}
  function spark(x,y,r){at(x,y,0,()=>{glow(0,0,2,'#ffd884a6');path('M-1 0Q-.1 -.06 0 -1.45Q.08 -.06 1 0Q.1 .06 0 1.45Q-.1 .06 -1 0','#fffdeb')},r)}
  function jewel(x,y,r){at(x,y,0,()=>{
    path('M0 -1L.77 0 0 1 -.77 0Z',pink(-1,1),'#ffdfa1',.15);
    path('M0 -.84V0H-.64Z','#fff4fc');path('M0 .84V0H.64Z','#841633');
  },r)}
  const colors=[['#ff6160','#dc1235','#7d0828'],['#ffe663','#efa30f','#ab5002'],['#5dbfff','#1a74da','#142584'],['#4ff0ab','#03a372','#005844'],['#664577','#321437','#140e2e'],['#ffb1c6','#ed5183','#89133f']];
  function ground(i){
    seed=17;const [light,base,shade]=colors[i];
    box(0,0,106,156,0,grad(0,0,29,151,shade,base,light,base,shade));
    // Engine-turned sunburst with a fine crosscut and a lacquer reflection.
    at(53,75,0,()=>{
      for(let j=0;j<72;j++)at(0,0,tau*j/72,()=>{
        path('M0 0L-5 -100H0Z',j%3?'#fff7dd14':'#ffecb526');
        path('M-2 -25Q-14 -60 0 -99',null,'#fff6d736',.36);
      });
      for(let j=0;j<13;j++){
        const p=new Path2D();
        for(let k=0;k<=480;k++){
          let a=k*tau/480,r=29+j*4.1+3.6*Math.sin(a*20+j*.38);
          p.lineTo(r*Math.cos(a),r*Math.sin(a));
        }
        shape(p,null,'#ffedc736',.38);
      }
    });
    for(let j=0;j<960;j++)disc(rand()*106,rand()*156,rand()*.5,'#fff4df56');
    if(i===4)for(let j=0;j<4;j++)at(53,76,Math.PI*j/2,()=>{
      path('M-41 -3 Q-45 -39 0 -53 L-1 -35 Q-30 -34 -30 -3Z',grad(-42,-6,0,-52,...colors[j]),'#ffe6be',.8);
    });
    // Folded satin tails, bevels and three gilt rays at each side.
    for(let side of [-1,1])at(53,0,0,()=>{
      for(let j=0;j<3;j++)at(0,7*j,0,()=>{
        path('M16 61 Q37 47 52 34 L52 39 Q43 50 16 66Z',rose(40,66),'#82313c',.48);
        path('M28 55 L51 36 L47 42Z','#fff8db');
      });
      path('M-1 23 C18 23 33 4 53 5 V16 Q36 12 21 23 L7 28Z',foil(0,52),'#7c333d',.45);
      path('M0 21 C17 19 40 1 53 4 L53 11 Q42 8 18 20Z',pearl(4,20),'#ffcf89',.65);
      path('M2 130 Q35 129 53 80 L53 104 Q38 134 8 135Z',grad(15,136,51,92,'#fff6fa','#fb7299','#fff1f3','#fa6897','#b22852'),foil(2,53),1.1);
      path('M2 134 Q37 132 53 104 M18 137Q38 130 52 112',null,'#ffda96',.65);
      for(let j=0;j<3;j++)at(0,j*2.4,0,()=>path('M0 139 Q23 139 42 125',null,'#ffd592b8',.6));
    },side,1);
    for(const [x,y,r] of [[15,49,2.4],[91,32,2.6],[13,106,3.2],[95,90,1.7],[26,134,2],[64,18,1.8]])spark(x,y,r);
    jewel(53,141,5);jewel(53,13,5);
    box(2,2,102,152,10,null,foil(1,104),3.8);box(4,4,98,148,8,null,'#64273b',1);box(5,5,96,146,7,null,'#ffdaa3',.8);
    box(1.5,1.5,103,153,10,null,pearl(0,156),1.2);
  }
  function badge(n){
    disc(0,1,9.6,'#4d072e9c');disc(0,0,9.2,foil(-9,9),'#762538',.6);
    disc(0,0,7.9,pink(-8,8),'#fff6c4',.6);disc(0,.2,7.1,null,'#94154e',.55);
    if(n===0){
      path('M-3.1 -1 Q-.3 -3 0 -5.8 Q2 -6 1.9 -4.1 L1.5 -2.5 L4.3 -2.5 Q6 -2.4 5.3 -.2 L4.3 3.9 Q4 5 2.4 5 L-3.1 4.5Z','#fff6d8','#892743',.45);
      box(-5.6,-1,2,5.7,.45,'#fff9d7');
    }else if(n===1){
      disc(0,0,5.8,rose(-6,6),'#ffef9b',.5);disc(0,0,4.6,'#f8b23a','#a9511b',.6);
      path('M0 -3.3 L2.9 0 0 3.3 -2.9 0Z','#b0541e','#fff9bb',.85);
    }else path('M0 -6.2L1.9 -2 6 -1.8 2.8 1.2 3.7 5.3 0 3.1 -3.8 5.3 -2.9 1.2 -6.1 -1.7 -1.8 -2Z',grad(0,-6,0,5,'#fff9cf','#ffdb6c','#ffc16c'),'#fffbde',.55);
  }
  function tv(){
    for(let side of [-1,1])at(0,0,0,()=>{
      path('M4 -26L15 -40',null,'#692038',4);path('M4 -26L15 -40',null,rose(-41,-25),2.9);
      disc(15,-40,2.6,pearl(-43,-37),'#a45333',.65);
      path('M16 24L25 25 23 32H17Z',rose(24,32),'#672639',.9);
    },side,1);
    box(-37,-29,74,60,14,'#601332');box(-37,-31,74,60,14,foil(-37,37),'#722737',.85);
    box(-35,-29,70,56,12,pearl(-29,28),'#fff6d8',.8);
    box(-32,-26,64,50,10,rose(-26,24),'#a04545',.6);
    // Clear window for the CSS enamel and the live game symbol.
    g.save();g.globalCompositeOperation='destination-out';box(-30,-24,60,46,9,'#000');g.restore();
    for(let x of [-33.5,33.5])for(let y of [-18,16])disc(x,y,1.05,rose(y-1,y+1),'#944232',.3);
    spark(-28,-27,3.6);spark(29,25,2.3);
  }
  begin(636,156,2);
  for(let i=0;i<6;i++)at(106*i,0,0,()=>{g.clip(box(0,0,106,156,0,'#84223c'));ground(i)});
  save('ground');
  begin(84,100);at(42,46,0,tv);
  path('M12 86H72L65 94H19Z',pink(85,95),foil(12,72),1);
  for(let j=0;j<3;j++)at(22+j*20,88,0,()=>badge(j));save('badge');
  begin(28,28);glow(14,14,14,'#fff285af');disc(14,14,8.4,null,'#fffac7',1.3);spark(20,8,4.9);spark(7,19,2.3);save('glint');
  begin(100,100);at(50,50,0,()=>{
    disc(0,0,39.5,null,foil(-43,43),8.5);disc(0,0,39.5,null,pink(-42,42),5.6);
    for(let j=0;j<48;j++)at(0,0,j*tau/48,()=>{
      if(j%6===0)jewel(0,-39.5,3);else disc(0,-39.5,.95,pearl(-40,-38));
    });
    for(let side of [-1,1])at(0,0,0,()=>{
      path('M10 35L33 28 40 40 30 38 26 46 9 40Z',pink(27,45),foil(13,36),.8);
      path('M5 -36L16 -48',null,'#882744',3.6);path('M5 -36L16 -48',null,rose(-48,-36),2.4);
      disc(16,-47,2.25,pearl(-49,-45),'#923a33',.5);
    },side,1);
    for(let j=0;j<3;j++)at((j-1)*15,j===1?40:37,0,()=>badge(j),.83);spark(-31,-27,5);spark(34,22,4);
  });save('ring');
  return layers;
}
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const p=await browser.newPage(),data=await p.evaluate(paint);
    const dir=path.resolve(process.argv[2]||path.join(__dirname,'../assets/skins'));
    fs.mkdirSync(dir,{recursive:true});
    for(const [name,value] of Object.entries(data))fs.writeFileSync(path.join(dir,name+'.webp'),Buffer.from(value,'base64'));
  }finally{await browser.close()}
})();
