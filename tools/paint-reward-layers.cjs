// Draw the two material sheets and detachable ornaments offline. No player, label or corner data in the art.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
function paint(){
  let c,g,seed=17;
  const art={},rand=()=> (seed=seed*16807%2147483647)/2147483647, pick=a=>a[Math.floor(rand()*a.length)];
  const tau=Math.PI*2;
  function begin(w,h,k=3){c=document.createElement('canvas');c.width=w*k;c.height=h*k;g=c.getContext('2d');g.scale(k,k);g.lineJoin=g.lineCap='round'}
  function save(name,q=.94){art[name]=c.toDataURL('image/webp',q).split(',')[1]}
  function at(x,y,a,f,k=1,sy=k){g.save();g.translate(x,y);g.rotate(a);g.scale(k,sy);f();g.restore()}
  function shade(p,colors){colors.forEach((v,i)=>p.addColorStop(i/(colors.length-1),v));return p}
  const grad=(x,y,X,Y,...cols)=>shade(g.createLinearGradient(x,y,X,Y),cols);
  const metal=(a,b)=>grad(0,a,0,b,'#fff9cd','#e7aa4b','#773d10','#ffd671','#fff6bf','#935115');
  function draw(f,s,l=1){if(f){g.fillStyle=f;g.fill()}if(s){g.lineWidth=l;g.strokeStyle=s;g.stroke()}}
  function line(arr,f,s,l){g.beginPath();g.moveTo(arr[0],arr[1]);for(let i=2;i<arr.length;i+=2)g.lineTo(arr[i],arr[i+1]);if(f)g.closePath();draw(f,s,l)}
  function rect(x,y,w,h,f,s,l,r=0){g.beginPath();g.roundRect(x,y,w,h,r);draw(f,s,l)}
  function dot(x,y,r,f,s,l,h=r){g.beginPath();g.ellipse(x,y,r,h,0,0,tau);draw(f,s,l)}
  function glow(x,y,r,col){dot(x,y,r,shade(g.createRadialGradient(x,y,0,x,y,r),[col,col.slice(0,7)+'00']))}
  function spark(x,y,r){glow(x,y,r*1.8,'#ffcf4980');line([x,y-r*1.35,x+r*.18,y-r*.16,x+r,y,x+r*.17,y+r*.13,x,y+r*1.35,x-r*.18,y+r*.14,x-r,y,x-r*.15,y-r*.16],'#fffbd0')}
  // Split a broken stroke into a loaded edge, a bristle and a thin ridge of light.
  function impasto(x,y,a,r,w,color){
    const dx=Math.cos(a)*r,dy=Math.sin(a)*r,b=(rand()-.5)*w;
    g.beginPath();g.moveTo(x-dx/2,y-dy/2);g.quadraticCurveTo(x-b*Math.sin(a),y+b*Math.cos(a),x+dx/2,y+dy/2);
    draw(null,color,w);if(w>.6){g.translate(0,-w*.35);draw(null,'#fff6ca40',w*.22);g.translate(0,w*.35)}
  }
  const winds=['#356ddb','#a1d6df','#4286cc','#68b3e5','#f8edaf','#11326a','#4b9cdc'];
  function vortex(x,y,R,turn,ink,w=.9){
    for(let j=0;j<14;j++){
      let a=turn+(j%2)*Math.PI;
      for(let i=0;i<116;i++){
        const t=i/116*A,ang=a+t,r=R*(1-i/117)+(j%7-3)*w+rand();
        if(r<.3)continue;
        impasto(x+Math.cos(ang)*r,y+Math.sin(ang)*r,ang+1.63,1.2+rand()*r*.24,.25+rand()*w,pick(ink));
      }
    }
  }
  const A=tau*1.3;
  function moon(x,y,r){
    glow(x,y,r*2.2,'#ffc13bd9');
    for(let i=0;i<190;i++){let a=rand()*tau,d=r*(.7+.85*rand());impasto(x+Math.cos(a)*d,y+Math.sin(a)*d,a+1.6,rand()*3+.3,.25+rand()*.55,pick(['#e8ad31','#fff2a7','#f8cf46','#ffe76c80']))}
    dot(x,y,r,'#ffec83');dot(x-r*.27,y-r*.2,r*.82,'#ce7d18');dot(x-r*.33,y-r*.23,r*.72,'#f7b526');
    for(let j=0;j<48;j++){let a=rand()*tau;impasto(x+Math.cos(a)*r*.93,y+Math.sin(a)*r*.93,a+1.6,rand()*3,.6,'#fff3b0')}
  }
  const oil=[['#670f30','#df1531','#ff6650','#a50023','#fd9275'],['#98410a','#f6a310','#ffe068','#cf6b06','#ffeea8'],['#092261','#1452c7','#358df0','#253b9b','#76ccfa'],['#02423d','#008554','#36c98c','#006449','#8af0bc'],['#160c35','#251858','#554e99','#372668','#ba92ff'],['#07122c','#0c316c','#245b9a','#162e6c','#77c2ef']];
  function canvasGround(slot){
    let p=oil[slot];rect(0,0,106,156,grad(0,0,0,156,'#081837',p[1],p[2],p[1],'#070e27'));
    for(let j=0;j<3450;j++){
      const x=rand()*106,y=rand()*156,a=Math.atan2(y-78,x-53)+1.65;
      const palette=y<11+4*Math.sin(x/14)?['#0b2347','#1a3d73','#235e97','#154889']:p;
      impasto(x,y,a+Math.sin(x/7+y/12)*.38,2+rand()*8,.28+rand()*1.08,pick(palette)+'ac');
    }
    if(slot===4)for(let j=0;j<4;j++)at(53,78,j*Math.PI/2,()=>{for(let i=0;i<400;i++){let a=rand()*1.57-2.5,r=rand()*35+23;impasto(Math.cos(a)*r,Math.sin(a)*r,a+1.67,rand()*12,.7+rand()*1.3,pick(oil[j]))}});
    for(let i=0;i<560;i++){
      let x=rand()*111-3,t=x/12,y=29+7*Math.cos(t)+Math.sin(x/20)*4+(rand()-.5)*10;
      impasto(x,y,Math.atan(-.62*Math.sin(t)+.2*Math.cos(x/20)),rand()*7,.34+rand()*.9,pick(winds));
    }
    vortex(42,23,13,2.9,winds,.74);vortex(67,35,6.5,-.6,winds,.42);
    moon(83,19,7.9);
    for(const [x,y,r] of [[12,43,3.3],[61,13,3.4],[93,48,2.8],[27,29,2.1],[74,116,2.2],[20,106,2]]){
      glow(x,y,r*2.4,'#ffcb3ec0');dot(x,y,r,'#e4921a','#ffe67c',.65);dot(x,y,r*.52,'#fff7ba');spark(x,y,r*1.35)
    }
    for(let i=0;i<62;i++){let x=rand()*106,y=rand()*115;dot(x,y,rand()*.57,'#ffefaf')}
    if(slot===5)vortex(51,77,42,-1.1,winds,1.2);
    // Painted foothills and a lit village along the bottom edge.
    for(let layer=0;layer<3;layer++){
      const base=x=>119+layer*8+Math.sin(x/11+layer)*4+Math.sin(x/26)*5;
      for(let x=0;x<107;x+=.4)rect(x,base(x),1,52,['#325889','#1a386c','#0d1d45'][layer]);
      for(let i=0;i<320;i++){
        let x=rand()*106,y=base(x)+rand()*7;impasto(x,y,Math.atan((base(x+1)-base(x-1))/2),rand()*5,.25+rand()*.9,pick(winds)+'bb');
      }
    }
    for(let i=0;i<23;i++){
      const x=rand()*100,y=130+rand()*20,w=rand()*6+3;
      rect(x,y,w,6,'#1c3451');line([x-1,y,x+1.8,y-2,x+w,y-2,x+w+1,y],pick(['#141632','#8d4e20','#385c88']));
      for(let j=0;j<w-1;j+=2)if(rand()>.4)rect(x+j,y+1,1,1.6,pick(['#fce376','#ffc436','#7b9fbc']));
    }
    line([43,143,43,129,45,120,47,129,47,143],'#0c182b');rect(44,131,1.4,3,'#ffe391');
    for(const [X,H,W] of [[12,63,8],[21,44,6],[7,48,6],[30,22,6]]){
      for(let j=0;j<260;j++){
        let t=rand(),x=X+Math.sin(t*9)*2+(rand()-.5)*W*1.9*Math.sqrt(t);
        impasto(x,154-H+t*H,1.45+Math.sin(t*8)*.3,rand()*11+1,.4+rand()*1.35,pick(['#080e27','#080f17','#102335','#070d21','#244046','#090e26']));
      }
    }
  }
  // Machine-cut modules. Each visible block has a top, two enamel walls and recessed brass studs.
  const dies=[['#ff9785','#db193b','#8e102f','#400f27'],['#fff298','#ffb318','#c36806','#622408'],['#83ddff','#2077ee','#163d9d','#0a1959'],['#92ffda','#14be87','#047350','#013339'],['#c9abff','#7251d7','#3d2782','#1c123f'],['#fff0ab','#e1a245','#955214','#44211a'],['#98ffe8','#34e8bc','#0a9473','#0b433a']];
  function block(x,y,w,h,d,n,stud=true){at(x,y,0,()=>{
    let [light,mid,dark,deep]=dies[n],U=w*8,V=h*8;
    const shadow='#0a071b';
    line([-V,V*.52,U-V,(U+V)*.52,U-V,(U+V)*.52+d+1,-V,V*.52+d+1],grad(-V,0,U-V,0,dark,mid,dark),shadow,.65);
    line([U,U*.52,U-V,(U+V)*.52,U-V,(U+V)*.52+d+1,U,U*.52+d+1],grad(0,0,U,U*.5+d,mid,dark,deep),shadow,.65);
    line([0,0,U,U*.52,U-V,(U+V)*.52,-V,V*.52],grad(-V,0,U,(U+V)*.52,light,mid,mid,dark),deep,.7);
    line([-V+.5,V*.52,0,.3,U-.5,U*.52],null,light,.72);
    line([-V+.6,V*.52+.4,U-V,(U+V)*.52+.1,U,U*.52],null,'#fff3bb93',.48);
    line([-V+.5,V*.52+d-1,U-V,(U+V)*.52+d-1,U-.3,U*.52+d-1],null,deep,.65);
    if(stud)for(let i=0;i<w;i++)for(let j=0;j<h;j++){
      let u=(i-j)*8,v=(i+j+1)*4.16;
      dot(u+.45,v+.45,3.25,'#12042985',null,0,1.72);
      dot(u,v,2.9,deep,null,0,1.48);rect(u-2.9,v-1.9,5.8,1.9,grad(u-3,0,u+3,0,light,dark,deep));
      dot(u,v-1.9,2.9,grad(u-2,v-3,u+2,v,light,mid),light,.28,1.48);
      dot(u-.6,v-2.55,1.6,'#fffdec80',null,0,.35);
    }
  })}
  function works(s){
    const n=s<4?s:4;
    rect(0,0,106,156,grad(0,0,80,156,dies[n][3],dies[n][1],dies[n][2],dies[n][3]));
    for(let j=-7;j<22;j++)for(let i=-6;i<21;i++){
      let x=53+8*(i-j),y=17+4.16*(i+j);
      if(x<0||x>106||y<0||y>156)continue;
      dot(x,y,2.85,dies[n][3],dies[n][0]+'8f',.4,1.65);dot(x,y+.3,1.8,dies[n][2],null,0,1);
    }
    for(const [x,y,w,h,d,t] of [[25,-6,3,3,9,4],[85,-6,5,2,7,4],[55,-5,2,4,6,n],[10,11,4,4,7,n],[72,5,4,2,7,n],[102,10,4,3,8,5],[33,15,2,4,8,n],[81,22,3,2,7,4],[97,30,3,3,12,n],[-4,42,3,3,8,4],[105,54,2,2,7,n],[1,80,2,3,12,n],[102,86,4,2,8,4],[16,98,2,4,8,n],[82,106,5,2,10,n],[42,108,4,4,9,n],[13,116,3,2,8,5],[77,121,2,3,8,4],[100,121,3,3,9,n],[28,127,5,3,7,n],[59,134,4,2,10,4],[5,138,3,2,9,4]]){
      block(x,y,w,h,d,s===4&&t===4?(Math.floor(x/26)+Math.floor(y/65)+4)%4:t);
    }
    if(s===5){glow(53,75,50,'#0b082dff');block(53,72,4,4,15,5);block(53,56,4,4,12,4);block(53,35,2,2,9,6)}
  }
  for(const [id,fn] of [['starry',canvasGround],['workshop',works]]){
    begin(636,156,2);
    for(let i=0;i<6;i++)at(106*i,0,0,()=>{seed=379;rect(0,0,106,156,'#0c182c');g.clip();fn(i)});
    save(id+'-ground',.92);
  }
  begin(88,88);
  at(44,44,0,()=>{
    for(let i=0;i<3;i++)at(0,0,i*tau/3,()=>{
      for(let j=0;j<135;j++){
        let a=rand()*1.85,r=32+a*4+rand()*3;
        impasto(r*Math.cos(a),r*Math.sin(a),a+1.45,.5+rand()*6,.25+rand()*.75,pick(['#fff7cc','#fbc138','#ffeb89','#fb8416','#fffde3']));
      }
      spark(35,0,5.3);
    });
  });save('starry-comets');
  begin(88,88);
  for(let a=0;a<4;a++)at(44,44,a*Math.PI/2,()=>{
    line([-40,-19,-40,-31,-31,-40,-20,-40,-20,-34,-15,-34,-15,-29,-27,-29,-29,-27,-29,-15,-34,-15,-34,-19],grad(-40,-40,-27,-27,'#ffe79e','#73401e','#ffd680','#854227'),'#0d0b1e',1);
    dot(-33,-33,2.3,'#160f37','#ffe8a1',.5);line([-34,-32,-32,-34],null,'#dec790',.8);
    line([-29,-19,-29,-26,-26,-29,-18,-29],null,'#fff4b9',1.3);
    for(const j of [-1,0,1])rect(j*5-1,-35,3,3,'#19102b','#765b82',.6);
  });save('workshop-mount');
  begin(42,29);block(21,3,2,2,7,5);line([8,14,21,21,34,14],null,'#562b10',1.3);glow(21,21,7,'#53ffcbcc');line([16,19,21,21.5,26,19],null,'#9ffff0',1.7);save('workshop-latch');
  for(const id of ['starry','workshop']){
    begin(100,100);at(50,50,0,()=>{
      dot(0,0,39.5,null,metal(-41,41),7);dot(0,0,39.6,null,id==='starry'?'#103771':'#2c1754',4.5);
      if(id==='starry'){
        for(let j=0;j<790;j++){const a=rand()*tau,r=37.4+rand()*4.4;impasto(r*Math.cos(a),r*Math.sin(a),a+1.57,rand()*5,.25+rand()*.6,pick(winds))}
        moon(24,-32,6.2);for(let a of [.4,1.6,2.3,3.46,4.6])spark(Math.cos(a)*40,Math.sin(a)*40,4.3);
      }else for(let j=0;j<8;j++)at(0,0,j*Math.PI/4,()=>{rect(-11,-42,22,5,metal(-42,-37),'#1b0933',.65,1);block(0,-48,1,1,3,j%2?5:4)});
    });save(id+'-ring');
  }
  return art;
}
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try{
    const p=await browser.newPage(),result=await p.evaluate(paint);
    const target=path.resolve(process.argv[2]||path.join(__dirname,'../assets/skins'));
    fs.mkdirSync(target,{recursive:true});
    for(const [name,data] of Object.entries(result))fs.writeFileSync(path.join(target,name+'.webp'),Buffer.from(data,'base64'));
  }finally{await browser.close()}
})();
