/* Offline painter. Uses playwright-core as in paint-salon.cjs. No rendering loop in the client. */
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path');
async function paint(){
  const images={};let g,c,seed=1907;
  const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
  function begin(w,h,k=1){c=document.createElement('canvas');c.width=w*k;c.height=h*k;g=c.getContext('2d');g.scale(k,k);g.lineJoin='round';g.lineCap='round'}
  function save(name,noise=0,q=.94){const d=g.getImageData(0,0,c.width,c.height);for(let i=0;i<d.data.length;i+=4){let v=(rnd()-.5)*noise;for(let j=0;j<3;j++)d.data[i+j]+=v}g.putImageData(d,0,0);images[name]=c.toDataURL('image/webp',q).split(',')[1]}
  function grad(h,stops){stops.forEach((x,i)=>h.addColorStop(i/(stops.length-1),x));return h}
  const vert=(y,b,...cols)=>grad(g.createLinearGradient(0,y,0,b),cols);
  const gold=(a,b)=>vert(a,b,'#fff1a5','#bc6922','#ffd976','#ffefb4','#905123','#ffd578');
  function fill(f,s,w=1){if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke()}}
  function line(coords,f,s,w){g.beginPath();g.moveTo(coords[0],coords[1]);for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);if(f)g.closePath();fill(f,s,w)}
  function box(x,y,w,h,f,s,l,r=0){g.beginPath();g.roundRect(x,y,w,h,r);fill(f,s,l)}
  function oval(x,y,a,b,f,s,l){g.beginPath();g.ellipse(x,y,a,b,0,0,2*Math.PI);fill(f,s,l)}
  function at(x,y,deg,fn,s=1,t=s){g.save();g.translate(x,y);g.rotate(deg*Math.PI/180);g.scale(s,t);fn();g.restore()}
  function star(x,y,r,col='#fff1af'){line([x,y-r,x+r*.18,y-r*.2,x+r,y,x+r*.18,y+r*.2,x,y+r,x-r*.18,y+r*.2,x-r,y,x-r*.18,y-r*.2],col)}
  begin(350,208);box(0,0,350,208,vert(0,208,'#071716','#185340','#0b2821'));for(let i=0;i<36;i++)at(175,117,i*10,()=>line([0,0,-11,-214,11,-214],'#ffe6930a'));
  for(const r of [89,95,102])oval(175,114,r,r,null,'#ffda814d',1);
  for(let i=0;i<80;i++)at(175,114,i*4.5,()=>line([0,92,0,i%5===0?103:97],null,'#f3cf7759',1));
  for(let i=0;i<56;i++)star(rnd()*350,rnd()*195,1+rnd()**5*6,'#efce7188');
  box(0,194,350,14,gold(194,214));oval(175,191,115,6,'#00130daa');save('salon/niche',8);
  begin(1220,550);at(610,275,0,()=>{
    oval(0,0,610,275,vert(-275,275,'#fadd91','#99602a','#fff8ba','#755021','#faba63'),'#39200f',2);
    oval(0,0,606,271,vert(-271,271,'#5e2c10','#9f5d27','#502710','#874820','#421a0b'));
    for(let i=0;i<110;i++){const z=rnd()*14;oval(0,0,606-z,271-z,null,rnd()>.5?'#ffbe5436':'#220c1044',rnd()*1.2)}
    oval(0,0,594,259,null,'#270d0b',5);oval(0,0,594,259,null,gold(-259,259),3);
    at(0,0,0,()=>oval(0,0,590,590,grad(g.createRadialGradient(-32,-85,32,0,0,590),['#237653','#155d42','#0a4934','#073224','#031e17'])),1,255/590);
    for(let i=0;i<27000;i++){let x=rnd()*1150-575,y=rnd()*494-247;if(x*x/330625+y*y/61009<1)line([x,y,x+1+rnd()*2,y-1],null,'#ffffff0a',.8)}
    for(let r of [0,6,13]){g.setLineDash(r===6?[5,7]:[]);oval(0,0,564-r,231-r,null,r===6?'#f7d89588':'#f7d89549',1.3)}
    for(const a of [0,180])at(0,0,a,()=>{for(const s of [1,-1])at(0,0,0,()=>{line([515,0,484,3,469,15,426,15,413,24,352,24],null,'#c7ad6688',1.5);line([455,0,440,5,397,5,387,12,359,12],null,'#c7ad6666');line([554,0,538,6,520,0],'#d1a254','#fcd589')},1,s);star(485,0,9);star(367,0,7,'#dec57a88')});
    for(const side of [-1,1])at(0,0,0,()=>{for(let j=0;j<6;j++)line([133+j*10,-89+j*7,317-j*7,-89+j*8,277-j*5,-72+j*8,152+j*10,-72+j*7],'#fdd9850e');for(let j=0;j<8;j++)star(205+j*16,49,4,'#f8d99755')},side,1);
  });save('salon/felt',12,.89);
  const colors={red:['#fd496a','#ad0933','#5e0526'],yellow:['#ffea64','#e5930f','#8c4606'],green:['#60eaa7','#078c65','#024232'],blue:['#66ceff','#195eda','#092970'],wild:['#6a4688','#2b1e45','#110d20'],back:['#41315f','#1e1136','#0c0a19']};
  function blossom(x,y,s){at(x,y,rnd()*90,()=>{for(let j=0;j<5;j++)at(0,0,j*72,()=>{g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-12,-8,-4,-17,0,-11);g.bezierCurveTo(4,-17,12,-8,0,0);fill(vert(-13,0,'#fff9e7','#ffccda','#ed5083'),'#e57e93',.5)});oval(0,0,2,2,'#ffcd63');for(let j=0;j<7;j++)at(0,0,51*j,()=>oval(0,-4,1,1,'#fff6c4'))},s)}
  function gems(x,y,r,col){line([x,y-r,x+r*.75,y,x,y+r,x-r*.75,y],col,'#ffde86',1);line([x,y-r*.75,x,y,x-r*.5,y],'#ffffffba');line([x,y+r*.75,x,y,x+r*.5,y],'#17112288')}
  for(const skin of ['rankapex','sakura','neon']){
    begin(106*6,156,2);
    Object.entries(colors).forEach(([key,p],i)=>at(106*i,0,0,()=>{
      box(0,0,106,156,vert(0,156,...p));g.clip();
      if(key==='wild')for(let j=0;j<4;j++)at(53,78,j*90,()=>line([0,0,-90,-90,90,-90],vert(-90,0,...Object.values(colors)[j])));
      const back=key==='back';
      if(skin==='rankapex'){
        for(let j=0;j<24;j++)at(53,78,15*j,()=>line([0,0,-8,-115,8,-115],'#fff3b419'));
        for(let j=0;j<3;j++)box(2+j*3,2+j*3,102-6*j,152-6*j,null,j===1?'#411820':gold(0,156),j===2?1:2.5,10-j*2);
        for(let side of [-1,1])at(53,74,0,()=>{for(let k=0;k<5;k++)line([12,-17+k*7,46-k*2,-36+k*10,40-k*2,-22+k*10,15,-5+k*7],gold(-36+k*10,-17+k*10),'#542312',.85);for(let y of [-47,58])star(32,y,4)},side,1);
        const shield=[53,40,87,54,82,97,53,119,24,97,19,54];line(shield,'#230d24','#4a2312',8);line(shield,vert(45,116,p[1],p[2],'#190b20'),gold(42,119),5);
        line([53,48,81,58,77,93,53,111,29,93,25,58],null,'#ffdf8588',1);
        line([32,41,25,17,42,27,53,9,64,27,81,17,74,41],gold(10,41),'#6c350e',1.1);box(31,38,44,6,gold(38,44),'#542410',.7,2);
        gems(53,28,9,p[1]);gems(53,119,9,p[0]);for(const x of [25,81])star(x,17,6);
        if(back){star(53,78,26);gems(53,78,17,'#13a881')}
        for(let j=0;j<3;j++)star(45+8*j,136,j===1?5:3);
      }else if(skin==='sakura'){
        box(2,2,102,152,null,'#fff1ce',4,10);box(6,6,94,144,null,'#e4b466',1.4,8);
        for(let x=0;x<135;x+=17)for(let y=0;y<180;y+=14)for(let r of [4,7,10])oval(x+(y%28?8:0),y,r,r,null,'#fff9c637',.7);
        for(let a of [0,180])at(53,78,a,()=>{line([52,-65,36,-50,44,-37,31,-18],null,'#6a1831',3);line([36,-50,4,-46,-11,-56],null,'#e8b86b',2);for(const pt of [[34,-49,1.1],[16,-49,.7],[42,-29,.55],[-7,-55,.45]])blossom(...pt)});
        oval(53,78,33,34,'#fff0cf','#ab5225',3);oval(53,78,31,32,null,'#e5a456',1.7);if(back)blossom(53,78,2.1);
      }else{
        const tube=back||key==='wild'?'#f350f7':p[0];box(0,0,106,156,'#03031568');
        for(let j=0;j<156;j+=4)box(0,j,106,1,'#12152366');
        for(const deg of [0,180])at(53,78,deg,()=>{g.shadowColor=tube;g.shadowBlur=9;
          for(let j=0;j<3;j++)line([38-j*10,-33,46,-44-j*8],null,j===1?'#ff5bdc':'#83faff',2);
          const path=[-47,19,-47,-59,-37,-72,28,-72,45,-56];line(path,null,tube,5);line(path,null,'#ffffed',1.4);
          line([-12,-56,13,-56,20,-48],null,'#65faff',2.5);
        });for(let r of [36,32]){const points=[];for(let j=0;j<8;j++)points.push(53+r*Math.cos((j+.5)*Math.PI/4),78+1.13*r*Math.sin((j+.5)*Math.PI/4));line(points,'#0b0a23',r===36?tube:'#79f5ff',r===36?3:1)}
        if(back)line([58,47,35,84,50,84,45,109,72,70,56,70],'#ffd555','#ff4d96',2);
      }
    }));save('skins/'+skin+'-set',skin==='sakura'?11:2,.95);
  }
  // 典藏常规款，牌心留给 HTML 数字和功能符号。
  function snow(x,y,r){
    for(let j=0;j<6;j++)at(x,y,j*60,()=>{
      line([0,0,0,-r],null,'#f4ffff',r*.093);
      for(const k of [.48,.69])line([-r*.18,-r*(k+.18),0,-r*k,r*.18,-r*(k+.18)],null,'#cbf9ff',r*.073);
    });
  }
  for(const skin of ['paper','ink','frost']){
    begin(636,156,2);
    Object.entries(colors).forEach(([key,p],i)=>at(i*106,0,0,()=>{
      const back=key==='back',dark='#15131f',cream='#fff2cd';
      if(back)p=skin==='paper'?['#459677','#174c45','#072725']:skin==='ink'?['#fe55a7','#bf238a','#38257e']:['#a5fcff','#3767ba','#132652'];
      box(0,0,106,156,vert(0,156,...p));g.clip();
      if(key==='wild')for(let j=0;j<4;j++)at(53,78,j*90,()=>line([0,0,-80,-120,80,-120],vert(-105,0,...Object.values(colors)[j])));
      if(skin==='paper'){
        box(3,3,100,150,null,cream,6,9);box(8,8,90,140,null,'#ffe89b',1.2,6);
        for(let a of [0,180])at(53,78,a,()=>{
          // 金色麦穗与书签折角
          line([-41,-33,-8,-51,9,-54,23,-54,36,-49],null,'#ffe1a4',1.1);
          for(let j=0;j<6;j++)at(27-j*7,-53+Math.pow(j-1,2)*.19,2-j*5,()=>{
            for(const side of [-1,1])line([0,0,-6,-side*3,-8,-side*7,-3,-side*5],cream);
          });
          line([45,-70,45,-41,16,-70],'#77371580');line([45,-70,42,-46,19,-69],vert(-70,-45,'#fffde8','#dfa55a'),'#ffe7aa');
          star(-39,-23,4);star(36,-30,3);
        });
        oval(53,80,34,40,'#65371d99');oval(53,78,34,40,vert(38,118,'#fffdfa','#fff2ca','#f0ca8d'),'#95552a',1.3);
        oval(53,78,30,36,null,'#b67a44',1);
        if(back)at(53,77,0,()=>{for(let k=0;k<8;k++)at(0,0,k*45,()=>{line([0,-26,-6,-6,0,0,6,-6],'#175848','#d1a45e');line([0,-26,0,0,6,-6],'#2d8873')});gems(0,0,9,'#bc681c')});
      }else if(skin==='ink'){
        for(let y=0;y<162;y+=6)for(let x=y%12?3:0;x<110;x+=6)oval(x,y,1.6,1.6,'#160f3060');
        for(let j=0;j<18;j++)at(53,78,j*20,()=>line([0,0,-4,-110,6,-65],'#fff6cb72'));
        box(2,2,102,152,null,dark,5,10);box(6,6,94,144,null,'#fffad9',2,6);
        const burst=[12,57,27,57,24,35,44,48,62,29,68,48,92,40,86,64,100,76,86,86,94,111,72,105,67,127,48,110,30,125,29,106,8,108,17,89,5,71,19,69];
        at(3,5,0,()=>line(burst,dark,dark,3));line(burst,'#fffbe0',dark,3);
        for(let a of [0,180])at(53,78,a,()=>{line([21,-64,38,-68,30,-59,39,-60,21,-45,26,-56,17,-54],'#ffed4e',dark,1.8);star(1,-58,5,'white')});
        if(back)at(53,78,12,()=>{line([-9,-25,10,-25,5,7,-5,7],'#ffaa14',dark,3);oval(0,18,7,7,'#ff4563',dark,3)});
      }else{
        const silver=vert(0,156,'#ffffff','#84a8d6','#d2f8ff','#fff','#6389b1','#e4ffff');
        box(3,3,100,150,null,silver,6,9);box(8,8,90,140,null,'#d2ffff',1,5);
        for(let a of [0,180])at(53,78,a,()=>{
          line([-45,-42,32,-70,45,-66,-45,3],'#ffffff46');line([-45,9,45,-61,45,-53,-45,14],'#ebffff44');
          for(let j=0;j<5;j++){let x=-18+j*13,h=[14,24,16,40,27][j];line([x-7,-69,x,-69+h,x+6,-69],'#e6ffffaa');line([x,-69,x,-69+h,x+6,-69],'#427db466')}
          snow(22,-52,13);star(-33,-32,6,'white');star(35,-26,3,'white');
        });
        const facet=[53,33,82,49,90,78,82,107,53,123,24,107,16,78,24,49];line(facet,vert(33,123,'#315c89','#092346','#060d24','#1e4a7a'),silver,6);line(facet,null,'#f6ffff',1.4);
        if(back)snow(53,78,27);
      }
    }));save('skins/'+skin+'-set',skin==='paper'?15:0,.92);
  }
  // 史诗卡面和牌匣封套。所有材质、齿轮、极光和像素图案只离线绘制一次。
  function cog(x,y,r,n){
    at(x,y,0,()=>{
      const metal=gold(-r,r);
      for(let j=0;j<n;j++)at(0,0,360*j/n,()=>box(-3,-r-3,6,7,metal,'#492611',1,1));
      oval(0,0,r,r,metal,'#3b2117',1.4);oval(0,0,r-4,r-4,'#1c1013','#fff097',1);
      for(let j=0;j<n;j++)at(0,0,360*j/n,()=>box(-1,-r+.8,2,2.5,'#783218'));
    });
  }
  for(const skin of ['wasteland','arcade','glacier']){
    begin(636,156,2);
    Object.entries(colors).forEach(([key,p],i)=>at(i*106,0,0,()=>{
      const back=key==='back',wild=key==='wild';
      if(back)p=skin==='arcade'?['#1c0877','#9414d5','#130644']:skin==='glacier'?['#0d174e','#105cb1','#3edbcd']:['#773826','#452126','#261019'];
      const hi=back||wild?['#ff9e37','#ff61ed','#75fff3'][['wasteland','arcade','glacier'].indexOf(skin)]:p[0];
      box(0,0,106,156,vert(0,156,p[2],p[1],p[0],p[1],p[2]));g.clip();
      if(wild)for(let j=0;j<4;j++)at(53,78,j*90,()=>line([0,0,-80,-123,80,-123],vert(-123,0,...Object.values(colors)[j])));
      if(skin==='wasteland'){
        for(let j=0;j<350;j++){const x=rnd()*106,y=rnd()*156;line([x,y,x+15*rnd(),y-5*rnd()],null,j%2?'#20080655':'#ffecb555',rnd()+.2)}
        for(let a of [0,180])at(53,78,a,()=>{
          line([-53,-78,53,-78,53,-22,44,-35,44,-55,28,-55,18,-64,-16,-64,-29,-60,-53,-60],vert(-78,-32,'#bd7640','#542311','#2a1511','#ae5b2d'),'#e9ad67',1.4);
          for(let j=0;j<7;j++)line([-17+5*j,-68,-14+5*j,-74],null,'#281411',3);
          for(const [x,y] of [[-44,-70],[44,-70],[49,-45]]){oval(x,y,3,3,gold(y-3,y+3),'#2e1c0e',1);line([x-1,y+1,x+1,y-1],null,'#532305',1.3)}
          box(-52,-32,8,64,'#2e1e22','#e9be74',1,3);
          for(let j=0;j<9;j++)line([-50,-28+j*6,-46,-24+j*6],null,'#edac38',2.5);
          cog(26,-45,12,10);oval(26,-45,5,5,'#ba511a','#ffd578');
        });
        if(back)cog(53,78,35,22);
        else oval(53,78,33,33,'#241619','#c78b4c',1);
        oval(53,78,28,28,vert(50,106,'#583126','#160e0c','#3d1911'),hi,1.6);
        if(back){cog(53,78,20,10);line([56,62,40,81,51,81,48,94,66,73,55,73],'#ffe88c','#ff8c18',1.3)}
      }else if(skin==='arcade'){
        const shell='#100c2b',cyan='#65faff';
        box(2,2,102,152,null,shell,5,10);box(6,6,94,144,null,hi,2,6);
        for(let j=0;j<22;j++){const x=8+4*Math.floor(rnd()*22),y=10+4*Math.floor(rnd()*33);box(x,y,2,2,'#ffffffb8')}
        for(let j=0;j<3;j++)box(34+j*13,14,9,4,j===1?'#ffff62':cyan,shell,1);
        const sprite=(rows,x,y,step,fill)=>rows.forEach((row,b)=>[...row].forEach((v,a)=>{if(v==='1')box(x+a*step,y+b*step,step,step,fill)}));
        sprite(['0110110','1111111','1111111','0111110','0011100','0001000'],71,13,3,'#ffedf8');
        box(12,36,82,84,shell,'#080619',3,8);box(16,40,74,76,'#0c1240',cyan,1.5,5);
        for(let j=0;j<16;j++)box(18,44+j*4,70,1,'#967dff22');
        for(let j=0;j<9;j++)box(22+j*7,108,5,3,j<5?cyan:j<7?'#ffd84d':'#ff4287');
        box(22,132,29,5,shell);box(34,122,5,21,shell);for(let j=0;j<2;j++)box(57+12*j,129-j*5,9,9,j?cyan:'#ff5287',shell,1.5,2);
        if(back)sprite(['0000110000','0001111000','0001111000','0011111100','0110110110','1111111111','1101111011','1000110001','0001001000'],28,51,5,'#ffe670');
      }else{
        const ice=vert(0,156,'#f2ffff','#59abff','#d1ffff','#4992d6','#ffffff');
        for(let j=0;j<90;j++){let y=8+rnd()*30;star(5+rnd()*96,y,rnd()**3*2+.3,'#eaffff')}
        for(let j=0;j<106;j++){let y=21+9*Math.sin(j/21)+3*Math.cos(j/10);box(j,y-25,1.1,30,vert(y-25,y+5,'#55cfff00','#85ffdc83','#75ffff00'))}
        for(let j=0;j<8;j++){const x=j*16-6,h=19+rnd()*21;line([x-18,55,x,h,x+21,54],'#28508799');line([x-18,55,x,h,x-4,h+15,x+2,h+10],'#d8ffffd9')}
        for(const side of [-1,1])at(53,78,0,()=>{
          for(let j=0;j<6;j++){let x=7+j*8,y=40+rnd()*27-j*6;
            line([x-9,78,x,y,x+5,y+9,x+10,78],ice,'#f8ffff',.9);line([x-9,78,x,y,x+1,78],'#0576c5a6');line([x,y,x+5,y+9,x+1,y+26],'#fff')}
          line([50,-74,42,-45,49,-12,43,23,50,72],null,'#ddffff',2);
        },side,1);
        box(2,2,102,152,null,ice,3,9);
        line([53,34,80,47,86,83,72,109,53,121,34,109,20,83,26,47],vert(34,121,'#063875','#071937','#085179'),ice,3);
        for(const a of [0,180])at(53,78,a,()=>{line([-27,-30,0,-43,27,-31,0,-33],'#79c4fdc9');line([-27,-30,-32,5,-22,-13],'#a4ebff88');star(25,-28,6,'#fff')});
        if(back){snow(53,78,24);gems(53,78,10,'#18deed')}
      }
    }));save('skins/'+skin+'-set',skin==='wasteland'?9:0,.94);
  }
  begin(230,300,2);box(0,0,230,300,vert(0,300,'#06352e','#1d6a50','#062c27','#031b1a'));
  for(let j=0;j<36;j++)at(115,116,j*10,()=>line([0,0,-9,-230,9,-230],'#dfffad0c'));
  for(const d of [5,10,15])box(d,d,230-2*d,300-2*d,null,gold(0,300),d===10?3:1,13);
  for(const a of [0,180])at(115,150,a,()=>{
    for(const s of [-1,1])at(0,0,0,()=>{line([96,-66,96,-104,69,-132,28,-132],null,gold(-132,-66),2);gems(85,-120,10,'#26c397');star(60,-125,5)},s,1);
    star(0,-119,11);for(const k of [-1,1])line([14*k,-119,46*k,-119],null,'#ffdc8a',1.4);
  });
  for(const r of [81,75,67])oval(115,126,r,r,null,gold(50,200),r===75?3:1);
  for(let j=0;j<60;j++)at(115,126,j*6,()=>line([0,69,0,j%5?72:79],null,'#ffedab',1));
  for(let j=0;j<8;j++)at(115,126,j*45,()=>gems(0,75,7,'#03926f'));
  save('salon/foil',6,.93);
  // 单独输出透明齿圈。中心挖空，转动时露出原牌色和静止数字。
  begin(80,80,3);cog(40,40,35,22);
  for(const angle of [0,120,240])at(40,40,angle,()=>{
    g.beginPath();g.arc(0,0,32.5,-1.56,-.77);fill(null,'#e75813',3.6);
    g.beginPath();g.arc(0,0,32.5,-1.56,-.77);fill(null,'#fff9af',1.8);
    oval(0,-32.5,2.6,2.6,'#fff9dd','#86330a',1);
  });
  g.globalCompositeOperation='destination-out';oval(40,40,29.5,29.5,'#000');
  save('skins/wasteland-rotor',0,.97);
  return images;
}
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});try{const page=await b.newPage();const art=await page.evaluate(paint);for(const [name,data] of Object.entries(art)){const bytes=Buffer.from(data,'base64');fs.writeFileSync(path.join(__dirname,'../assets',name+'.webp'),bytes);console.log(name,bytes.length)}}finally{await b.close()}})();