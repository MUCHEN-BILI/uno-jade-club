/* B0 + B1 补丁：诊断日志 / 盲盒经济修复 / 回合倒计时与托管 / 手牌两行布局
   幂等：以 B1 标记注释判断是否已应用 */
const fs = require('fs');
const F = 'D:/doooo/uno-jade-club/index.html';
let s = fs.readFileSync(F, 'utf8');
let n = 0;
function rep(name, from, to) {
  if (s.includes('/*__B1__' + name + '__END*/') || s.includes('<!--__B1__' + name + '__END-->')) { console.log('SKIP ' + name); return; }
  if (!s.includes(from)) { console.error('!! MISS ' + name); process.exitCode = 1; return; }
  s = s.replace(from, to);
  n++; console.log('OK ' + name);
}

/* ===================== B0：错误捕获 + 诊断信息 ===================== */
rep('errcap',
`<script>
/*__SFX__engine-pre__END*/`,
`<script>
/* ============ 错误捕获 + 诊断信息（B0） ============ */
window.__ERRLOG=[];
(function(){
  function pushErr(msg,src,line,col){
    try{
      window.__ERRLOG.push({t:new Date().toISOString(),m:String(msg||'').slice(0,300),s:String(src||'').slice(0,140),l:line||0,c:col||0});
      if(window.__ERRLOG.length>20)window.__ERRLOG.shift();
    }catch(e){}
  }
  window.addEventListener('error',function(e){
    if(e&&e.target&&e.target!==window&&e.target.tagName){pushErr('资源加载失败: '+(e.target.src||e.target.href||e.target.tagName),'',0,0);return;}
    pushErr(e.message,e.filename,e.lineno,e.colno);
  },true);
  window.addEventListener('unhandledrejection',function(e){
    var r=e&&e.reason;pushErr('Promise: '+((r&&(r.stack||r.message))||r),'',0,0);
  });
  window.__diagText=function(){
    try{
      var sv=SAVE||{},b=document.body,st=document.getElementById('stage');
      var sr=st?st.getBoundingClientRect():{width:0,height:0};
      var errs=(window.__ERRLOG||[]).slice(-8).map(function(x){return '['+x.t+'] '+x.m+(x.s?' @'+x.s+':'+x.l+':'+x.c:'');});
      var lines=[
        'UNO 翡翠牌馆 诊断信息',
        '版本: '+(window.__BUILD__||'?'),
        '时间: '+new Date().toLocaleString(),
        '画质: '+({0:'低',1:'中',2:'高'}[sv.quality|0]||'?')+' | perf: '+(b.classList.contains('perf')?'on':'off')+' | lite: '+(b.classList.contains('lite')?'on':'off'),
        '设备: '+(b.classList.contains('touch')?'触屏':'桌面')+' / '+(b.classList.contains('toy')?'Toy容器':'普通浏览器'),
        '屏幕: '+window.innerWidth+'x'+window.innerHeight+' @DPR'+(window.devicePixelRatio||1)+' | stageW='+(typeof stageW!=='undefined'?stageW:'?')+' 舞台='+Math.round(sr.width)+'x'+Math.round(sr.height),
        'UA: '+navigator.userAgent,
        '皮肤: '+((sv.equipped&&sv.equipped.skin)||'classic')+' | 头像框: '+((sv.equipped&&sv.equipped.frame)||'-')+' | 称号: '+((sv.equipped&&sv.equipped.title)||'-'),
        '对局: 模式='+(typeof gameMode!=='undefined'?gameMode:'-')+' phase='+(typeof phase!=='undefined'?phase:'-')+' busy='+(typeof busy!=='undefined'?busy:'-'),
        '联机: '+(typeof ONLINE!=='undefined'&&ONLINE.on?('on '+(ONLINE.inGame?'inGame':'lobby')):'off'),
        '存档: UO='+sv.beans+' 胜/负='+sv.wins+'/'+sv.losses+' 皮肤='+(((sv.owned&&sv.owned.skins)||[]).length),
        '最近错误('+errs.length+'):'+(errs.length?'\\n  '+errs.join('\\n  '):' 无')
      ];
      return lines.join('\\n');
    }catch(e){return '诊断信息生成失败: '+e.message;}
  };
  window.__copyDiag=function(){
    var txt=window.__diagText();
    function ok(){try{toast('📋 诊断信息已复制，粘贴给开发者即可');}catch(e){}}
    function fb(){
      try{
        var ta=document.createElement('textarea');ta.value=txt;ta.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();ok();
      }catch(e){try{toast('复制失败，请手动截图');}catch(_){}}
    }
    try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(ok,fb);else fb();}catch(e){fb();}
  };
})();
/*__B1__errcap__END*/
/*__SFX__engine-pre__END*/`);

rep('diag-row',
`      <div class="setting-row"><div><div class="setting-label">🧹 清除游戏数据</div>`,
`      <div class="setting-row"><div><div class="setting-label">📋 诊断信息</div><div class="setting-desc">遇到卡顿/报错时点这里，一键复制版本、机型、画质与最近错误</div></div><button class="setting-btn" id="setCopyDiag">复制诊断</button></div>
      <!--__B1__diag-row__END-->
      <div class="setting-row"><div><div class="setting-label">🧹 清除游戏数据</div>`);

rep('diag-handler',
`if($('setRealSfxToggle'))$('setRealSfxToggle').onclick=()=>{`,
`if($('setCopyDiag'))$('setCopyDiag').onclick=()=>{try{window.__copyDiag();}catch(e){}};
/*__B1__diag-handler__END*/
if($('setRealSfxToggle'))$('setRealSfxToggle').onclick=()=>{`);

/* ===================== B1：盲盒经济修复 ===================== */
rep('gacha-const',
`const GACHA_COST=200, PITY_HARD=30, FRAG_COST=50;`,
`const GACHA_COST=200, PITY_HARD=30, FRAG_COST=50, LEGEND_PITY=80;   // 30 张必出史诗以上；80 张必出传说（硬保底）`);

rep('gacha-unowned',
`function gachaUnowned(){return gachaPoolAll().filter(id=>{const i=gachaItemInfo(id);return !SAVE.owned[i.cat].includes(id);});}`,
`function gachaUnowned(){return gachaPoolAll().filter(id=>{const i=gachaItemInfo(id);return !SAVE.owned[i.cat].includes(id)&&(SAVE.frag[id]||0)<FRAG_COST;});}   // 已拥有 或 碎片已满 50 → 踢出池`);

rep('gacha-roll',
`  const cnt=SAVE.pity||0;
  const epicBoost=cnt>=10?Math.min((cnt-9)*.05,.55):0;
  const roll=Math.random();let rar;
  if(roll<GACHA_RATE[0].p+(cnt>=25?(cnt-24)*.1:0))rar='legend';`,
`  const cnt=SAVE.pity||0, cntL=SAVE.pityLegend||0;
  const epicBoost=cnt>=10?Math.min((cnt-9)*.05,.55):0;
  const roll=Math.random();let rar;
  if(roll<GACHA_RATE[0].p+(cnt>=25?(cnt-24)*.1:0)||cntL>=LEGEND_PITY-1)rar='legend';   // 80 张硬保底传说`);

rep('gacha-roll-pity',
`  SAVE.pity=(rar==='epic'||rar==='legend')?0:cnt+1;
  return pool[Math.floor(Math.random()*pool.length)];`,
`  SAVE.pity=(rar==='epic'||rar==='legend')?0:cnt+1;
  SAVE.pityLegend=(rar==='legend')?0:cntL+1;
  return pool[Math.floor(Math.random()*pool.length)];`);

rep('gacha-pull',
`    if(cur>=FRAG_COST){
      // 碎片已满 50：再次抽到不再堆碎片，自动转化为等价 UO（1 碎片 = 皮肤价/50 UO）
      const uoadd=Math.max(1,Math.round(add*price/FRAG_COST));
      SAVE.beans+=uoadd;
      cards.push({id,cat:info.cat,rar:info.rar,name:info.name,add,uoadd,price,converted:true,total:cur});
    }else{
      SAVE.frag[id]=cur+add;
      cards.push({id,cat:info.cat,rar:info.rar,name:info.name,add,total:cur+add,converted:false,price});
    }`,
`    if(cur>=FRAG_COST)continue;   // 碎片已满：已踢出池，不再产出（也不折算 UO）
    SAVE.frag[id]=Math.min(FRAG_COST,cur+add);
    cards.push({id,cat:info.cat,rar:info.rar,name:info.name,add,total:Math.min(FRAG_COST,cur+add),converted:false,price});`);

rep('gacha-btn',
`$('gachaBtn').onclick=()=>{
  if(SAVE.beans<GACHA_COST){toast('UO 不够，去打几局吧！');return;}`,
`$('gachaBtn').onclick=()=>{
  if(!gachaUnowned().length){toast('🎉 盲盒已全部集齐，暂无新物品可抽');return;}
  if(SAVE.beans<GACHA_COST){toast('UO 不够，去打几局吧！');return;}`);

rep('gacha-render',
`  if(isGacha){
    $('pityFill').style.width=(SAVE.pity/PITY_HARD*100)+'%';
    $('pityText').textContent=SAVE.pity>=10?\`距离保底还差 \${PITY_HARD-SAVE.pity} 张（软保底已触发！）\`:\`距离保底还差 \${PITY_HARD-SAVE.pity} 张\`;
    return;
  }`,
`  if(isGacha){
    const left=gachaUnowned().length;
    $('pityFill').style.width=((SAVE.pity||0)/PITY_HARD*100)+'%';
    $('pityText').textContent=(left?'':'🎉 已全部集齐 · ')+\`史诗保底还差 \${Math.max(0,PITY_HARD-(SAVE.pity||0))} 张\`+((SAVE.pity||0)>=10?'（软保底已触发）':'')+\` · 传说保底还差 \${Math.max(0,LEGEND_PITY-(SAVE.pityLegend||0))} 张\`;
    const gb=$('gachaBtn');
    if(gb){gb.disabled=(left===0);gb.textContent=(left===0)?'🎉 已全部集齐 · 暂无可抽':'开一盒 · '+GACHA_COST+' UO';}
    return;
  }`);

rep('gacha-rate-text',
`<div class="rate-table">概率公示：传说 2% · 史诗 8% · 稀有 30% · 普通 60%<br>10 张后史诗概率递增 · 30 张必出史诗以上<br>每盒出 2~6 张卡（平均 4 张），每张随机得 1~10 个卡牌皮肤碎片<br>每种皮肤碎片集满 50 个，即可在「盲盒碎片」页兑换对应皮肤<br>碎片已满 50 的皮肤再次抽到，自动转化为等价 UO（按皮肤价格折算）</div>`,
`<div class="rate-table">概率公示：传说 2% · 史诗 8% · 稀有 30% · 普通 60%<br>10 张后史诗概率递增 · 30 张必出史诗以上 · 80 张必出传说（硬保底）<br>每盒出 2~6 张卡（平均 4 张），每张随机得 1~10 个卡牌皮肤碎片<br>每种皮肤碎片集满 50 个，即可在「盲盒碎片」页兑换对应皮肤<br>集满 50 碎片的皮肤会从盲盒池中移除，不再重复产出；全部集齐后盲盒自动关闭</div>`);

/* ===================== B1：回合倒计时 / 超时摸牌 / 托管 ===================== */
rep('turn-vars',
`let pendingWild=null,hinted=null,drawnCardId=null;   // drawnCardId：本回合摸到的那张牌（只有它能出）`,
`let pendingWild=null,hinted=null,drawnCardId=null;   // drawnCardId：本回合摸到的那张牌（只有它能出）
/* ============ 回合倒计时 / 超时自动摸牌 / AI 托管 ============ */
const TURN_TIME=25000;
let turnTimer=null,turnDeadline=0,turnRemainMs=0,turnTimerPaused=false,turnTimeoutCount=0,autoPlay=false;
function updateAutoBadge(){const b=$('autoBadge');if(b)b.style.display=autoPlay?'block':'none';}
function stopTurnTimer(){if(turnTimer){clearInterval(turnTimer);turnTimer=null;}const el=$('turnTimer');if(el)el.classList.remove('show','warn');}
function startTurnTimer(ms){
  stopTurnTimer();
  if(phase!=='human'||gameOver||busy||dealing||gamePaused)return;
  if(typeof ONLINE!=='undefined'&&ONLINE.on&&ONLINE.inGame)return;
  const total=(ms&&ms>0)?ms:TURN_TIME;
  turnDeadline=Date.now()+total;
  const el=$('turnTimer'),num=$('turnTimerNum');if(!el||!num)return;
  el.classList.add('show');el.classList.remove('warn');
  const tick=()=>{
    const left=Math.max(0,Math.ceil((turnDeadline-Date.now())/1000));
    num.textContent=left;el.classList.toggle('warn',left<=5);
    if(Date.now()>=turnDeadline){stopTurnTimer();onTurnTimeout();}
  };
  num.textContent=Math.ceil(total/1000);
  turnTimer=setInterval(tick,200);tick();
}
function noteManualAction(){
  turnTimeoutCount=0;
  if(autoPlay){autoPlay=false;updateAutoBadge();}
}
function onTurnTimeout(){
  if(gameOver||phase!=='human'||busy)return;
  if(typeof ONLINE!=='undefined'&&ONLINE.on&&ONLINE.inGame)return;
  turnTimeoutCount++;
  if(turnTimeoutCount>=2&&!autoPlay){autoPlay=true;updateAutoBadge();toast('⏰ 连续超时，已开启 AI 托管（点左下角可取消）',2200);}
  toast('⏰ 超时 · 自动摸 1 张并跳过',1500);
  autoDrawEnd();
}
function autoDrawEnd(){
  if(busy||gameOver||phase!=='human')return;
  hinted=null;stopTurnTimer();
  if(drawStack>0){
    const n=drawStack;drawStack=0;stackType=null;
    if(gameMode==='skill'&&players[0].shield>0){
      players[0].shield--;const prev=((current-dir)%4+4)%4;deckRefill();
      for(let i=0;i<n;i++)players[prev].hand.push(deck.pop());
      toast(\`🛡 护盾反弹！\${players[prev].name} 替你抽了 \${n} 张\`,1900);
      say(prev,pick(LINES.hurt));try{SND.skill('shield');}catch(e){}
      busy=true;render();setTimeout(()=>{nextTurn();beginTurn(gen);},700);return;
    }
    deckRefill();for(let i=0;i<n;i++)players[0].hand.push(deck.pop());
    maybeBonusSkillCard(players[0]);SND.drawMany(n);toast(\`超时 · 自动抽了 \${n} 张牌\`);busy=true;render();
    setTimeout(()=>{nextTurn();beginTurn(gen);},560);return;
  }
  deckRefill();const c=deck.pop();
  if(c){c._skin=players[0].skin||'classic';players[0].hand.push(c);}
  drewThisTurn=true;drawnCardId=c?c.id:null;SND.draw();maybeBonusSkillCard(players[0]);
  busy=true;render();
  if(c){flyIn(c,()=>{if(gameOver)return;nextTurn();beginTurn(gen);});}
  else{setTimeout(()=>{nextTurn();beginTurn(gen);},300);}
}
function autoPlayTurn(g){
  if(!autoPlay||gameOver||phase!=='human'||busy)return;
  if(typeof ONLINE!=='undefined'&&ONLINE.on&&ONLINE.inGame)return;
  if(gamePaused){setTimeout(()=>autoPlayTurn(g),400);return;}
  const hand=players[0].hand;let idx=-1;
  for(let i=0;i<hand.length;i++){
    const c=hand[i];if(!canPlay(c))continue;
    if(drewThisTurn&&c.id!==drawnCardId&&c.type!=='skill')continue;
    idx=i;break;
  }
  if(idx>=0){
    const c=hand[idx];
    const color=(c.type==='wild'||c.type==='wd4'||c.type==='skill')?aiChooseColor(players[0]):null;
    const el=document.querySelector('#hand .card[data-cid="'+gen+'|'+c.id+'"]');
    doPlay(0,idx,color,el);
  }else autoDrawEnd();
}
/*__B1__turn-vars__END*/`);

rep('turn-html',
`  <div class="table"></div>`,
`  <div class="table"></div>
  <div class="turn-timer" id="turnTimer"><span id="turnTimerNum">25</span><small>秒</small></div>
  <button id="autoBadge" class="auto-badge" style="display:none">🤖 托管中 · 点此取消</button>
  <!--__B1__turn-html__END-->`);

rep('turn-css',
`</style>`,
`.turn-timer{position:absolute;left:50%;top:74px;transform:translateX(-50%);z-index:20;display:none;align-items:center;gap:3px;padding:4px 14px;border-radius:999px;background:rgba(8,24,18,.84);border:1px solid rgba(246,217,138,.55);color:#ffe9a8;font-weight:900;font-size:17px;font-variant-numeric:tabular-nums;box-shadow:0 4px 14px rgba(0,0,0,.4);pointer-events:none}
.turn-timer.show{display:flex}
.turn-timer.warn{color:#ff8a7a;border-color:#ff8a7a;animation:turnWarn .5s infinite alternate}
@keyframes turnWarn{to{box-shadow:0 0 18px rgba(255,106,92,.7)}}
.turn-timer small{font-size:10px;font-weight:700;opacity:.8}
.auto-badge{position:absolute;left:22px;bottom:26px;z-index:12;padding:8px 14px;border-radius:12px;border:1px solid rgba(246,217,138,.6);background:rgba(10,26,20,.88);color:#ffe9a8;font-size:12.5px;font-weight:800;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.45)}
.gacha-btn:disabled{opacity:.55;cursor:not-allowed;filter:grayscale(.4);transform:none!important}
/*__B1__turn-css__END*/
</style>`);

rep('beginTurn-stop',
`  busy=false;drewThisTurn=false;drawnCardId=null;
  if(gameMode==='skill'&&players[current]){`,
`  busy=false;drewThisTurn=false;drawnCardId=null;stopTurnTimer();
  if(gameMode==='skill'&&players[current]){`);

rep('beginTurn-human',
`  if(phase==='human'){hint(drawStack>0?'可叠 +2/+4，或抽牌':'轮到你了 · 点击亮起的卡牌出牌');return;}`,
`  if(phase==='human'){hint(drawStack>0?'可叠 +2/+4，或抽牌':'轮到你了 · 点击亮起的卡牌出牌');startTurnTimer();if(autoPlay)setTimeout(()=>autoPlayTurn(g),700);return;}`);

rep('doPlay-stop',
`function doPlay(playerIdx,cardIdx,chosenColor,sourceEl){
  if(busy||gameOver)return;busy=true;`,
`function doPlay(playerIdx,cardIdx,chosenColor,sourceEl){
  if(busy||gameOver)return;busy=true;
  if(playerIdx===0)stopTurnTimer();`);

rep('draw-manual',
`  if(typeof ONLINE!=='undefined'&&ONLINE.on&&ONLINE.inGame){hinted=null;onlineSend({t:'draw'});return;}
  hinted=null;`,
`  if(typeof ONLINE!=='undefined'&&ONLINE.on&&ONLINE.inGame){hinted=null;onlineSend({t:'draw'});return;}
  hinted=null;noteManualAction();stopTurnTimer();`);

rep('draw-flyin',
`    if(canPlay(c))hint('抽到的牌可以出！或点「过」');
    else if(bonus)hint('没牌可出，但摸到了技能牌！可打出或点「过」');
    else{hint('不能出 · 自动跳过');setTimeout(()=>{nextTurn();beginTurn(gen);},500);}`,
`    if(canPlay(c)){hint('抽到的牌可以出！或点「过」');startTurnTimer();}
    else if(bonus){hint('没牌可出，但摸到了技能牌！可打出或点「过」');startTurnTimer();}
    else{hint('不能出 · 自动跳过');setTimeout(()=>{nextTurn();beginTurn(gen);},500);}`);

rep('pass-manual',
`if(phase==='human'&&!busy){busy=true;render();hint('放弃出牌');setTimeout(()=>{nextTurn();beginTurn(gen);},380);}};`,
`if(phase==='human'&&!busy){noteManualAction();stopTurnTimer();busy=true;render();hint('放弃出牌');setTimeout(()=>{nextTurn();beginTurn(gen);},380);}};
if($('autoBadge'))$('autoBadge').onclick=()=>{if(!autoPlay)return;autoPlay=false;updateAutoBadge();turnTimeoutCount=0;toast('已取消托管');if(phase==='human'&&!busy)startTurnTimer();};
/*__B1__auto-badge__END*/`);

rep('card-click-manual',
`  const c=players[0].hand[idx];
  if(!canPlay(c)){toast('这张牌不能出');return;}
  if(IS_TOUCH&&handSelEl!==el){selectHandCard(el);return;}`,
`  const c=players[0].hand[idx];
  if(!canPlay(c)){toast('这张牌不能出');return;}
  noteManualAction();
  if(IS_TOUCH&&handSelEl!==el){selectHandCard(el);return;}`);

rep('startGame-reset',
`  current=0;dir=1;drawStack=0;stackType=null;phase='human';drewThisTurn=false;drawnCardId=null;busy=true;gameOver=false;hinted=null;`,
`  current=0;dir=1;drawStack=0;stackType=null;phase='human';drewThisTurn=false;drawnCardId=null;busy=true;gameOver=false;hinted=null;
  stopTurnTimer();turnTimeoutCount=0;autoPlay=false;updateAutoBadge();`);

rep('startGame-dealt',
`    busy=false;render();hint('轮到你了 · 点击亮起的卡牌出牌');SND.turn();`,
`    busy=false;render();hint('轮到你了 · 点击亮起的卡牌出牌');SND.turn();startTurnTimer();`);

rep('endRound-stop',
`  gameOver=true;phase='over';busy=false;
  resetUno();hideHint();$('devWinBtn').style.display='none';`,
`  gameOver=true;phase='over';busy=false;
  stopTurnTimer();autoPlay=false;updateAutoBadge();
  resetUno();hideHint();$('devWinBtn').style.display='none';`);

rep('exit-stop',
`  busy=false;gameOver=false;phase='menu';hinted=null;`,
`  busy=false;gameOver=false;phase='menu';hinted=null;stopTurnTimer();autoPlay=false;updateAutoBadge();turnTimeoutCount=0;`);

rep('pause-timer',
`  if(gamePaused||!inGameNow()||gameOver)return;
  gamePaused=true;`,
`  if(gamePaused||!inGameNow()||gameOver)return;
  gamePaused=true;
  if(turnTimer){clearInterval(turnTimer);turnTimer=null;turnRemainMs=Math.max(0,turnDeadline-Date.now());turnTimerPaused=true;}`);

rep('resume-timer',
`function resumeGame(){
  if(!gamePaused)return;
  gamePaused=false;`,
`function resumeGame(){
  if(!gamePaused)return;
  gamePaused=false;
  if(turnTimerPaused){turnTimerPaused=false;if(turnRemainMs>0&&phase==='human'&&!busy&&!gameOver){const rem=turnRemainMs;turnRemainMs=0;startTurnTimer(rem);}}`);

/* ===================== B1：手牌过多两行布局 ===================== */
rep('hand-layout',
`  const spread=Math.min(80,760/Math.max(n,1));
  // 手牌按「局号|卡牌id」复用已有 DOM：出牌时只删 1 张 + 更新其余位置，不再整手重建
  const existing=new Map();
  [...hand.children].forEach(el=>{const cid=el.dataset&&el.dataset.cid;if(cid&&!existing.has(cid))existing.set(cid,el);else el.remove();});
  const used=new Set();
  cards.forEach((c,i)=>{
    const off=i-(n-1)/2,tx=off*spread,rot=off*Math.min(4.4,44/Math.max(n,1)),ty=off*off*1.9;`,
`  // 手牌过多：两行排布 + 收窄弧线，避免溢出屏幕且保持可点
  const twoRow=n>16, perRow=twoRow?Math.ceil(n/2):n;
  const spread=Math.min(80,1040/Math.max(perRow,1));
  const arcK=Math.min(1.9,22/Math.max(1,(perRow-1)*(perRow-1)/4));
  // 手牌按「局号|卡牌id」复用已有 DOM：出牌时只删 1 张 + 更新其余位置，不再整手重建
  const existing=new Map();
  [...hand.children].forEach(el=>{const cid=el.dataset&&el.dataset.cid;if(cid&&!existing.has(cid))existing.set(cid,el);else el.remove();});
  const used=new Set();
  cards.forEach((c,i)=>{
    let row=0,col=i,cols=perRow;
    if(twoRow){row=i<perRow?0:1;col=row===0?i:i-perRow;cols=row===0?perRow:(n-perRow);}
    const off=col-(cols-1)/2,tx=off*spread,rot=off*Math.min(4.4,44/Math.max(cols,1)),ty=off*off*arcK-(twoRow&&row===1?112:0);`);

s = s.replace(/window\.__BUILD__='[^']*'/, "window.__BUILD__='2026-12-26.2030'");
console.log('OK 版本号 -> 2026-12-26.2030');
fs.writeFileSync(F, s, 'utf8');
console.log('DONE', n);
