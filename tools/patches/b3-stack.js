/* B3：UNO 叠叠叠 —— 叠加牌(+6/+8/+12)、3 命淘汰、28 张炸弹、烫手山芋、4 角色技能 */
const fs = require('fs');
const F = 'D:/doooo/uno-jade-club/index.html';
let s = fs.readFileSync(F, 'utf8');
let n = 0;
function rep(name, from, to) {
  if (s.includes('/*__B3__' + name + '__END*/') || s.includes('<!--__B3__' + name + '__END-->')) { console.log('SKIP ' + name); return; }
  if (!s.includes(from)) { console.error('!! MISS ' + name); process.exitCode = 1; return; }
  s = s.replace(from, to); n++; console.log('OK ' + name);
}

/* ===================== 1. CSS ===================== */
rep('css',
`</style>`,
`/* ===== B3：UNO 叠叠叠 UI ===== */
.stack-chips{position:absolute;left:50%;bottom:228px;transform:translateX(-50%);z-index:14;display:none;flex-direction:column;align-items:center;gap:6px;pointer-events:none}
.stack-chip{display:none;align-items:center;gap:6px;padding:5px 14px;border-radius:999px;font-size:12.5px;font-weight:900;letter-spacing:.5px;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.45)}
.stack-chip.bomb{color:#fff;background:linear-gradient(180deg,#d63a2a,#8a1c12);border:1px solid #ffb4a4}
.stack-chip.potato{color:#2a1406;background:linear-gradient(180deg,#ffd27a,#f08a2a);border:1px solid #ffe9a8}
.opponent.out,.player-info.out{filter:grayscale(1) brightness(.55);opacity:.7}
.opponent.out .avatar-wrap::after{content:"淘汰";position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-12deg);font-size:13px;font-weight:900;color:#ff5c5c;border:2px solid #ff5c5c;padding:1px 6px;border-radius:6px;background:rgba(0,0,0,.6);z-index:5}
.potato-mark{position:absolute;left:50%;top:-10px;transform:translateX(-50%);display:none;font-size:15px;z-index:6;animation:potatoPulse .6s infinite alternate;filter:drop-shadow(0 0 6px rgba(255,140,40,.9))}
@keyframes potatoPulse{to{transform:translateX(-50%) scale(1.25)}}
.card .oval span.long{font-size:32px;letter-spacing:-2px}
/*__B3__css__END*/
</style>`);

/* ===================== 2. HTML：叠叠叠入口 / 角色弹层标题 / 山芋与炸弹提示 ===================== */
rep('more-card',
`<div class="mode-card stack" id="modeStack"><div class="mc-new">NEW</div><div class="mc-en">STACK UP</div><div class="mc-name">UNO 叠叠叠</div><div class="mc-desc">+6/+8/+12 万能叠加牌、每人 3 条命、手牌 28 张进炸弹状态、烫手山芋传炸弹，谁手里爆谁扣命</div><div class="mc-tag">3 命混战 · 即将开放</div><div class="mc-soon">开发中 · B3 上线</div></div>`,
`<div class="mode-card stack" id="modeStack"><div class="mc-new">NEW</div><div class="mc-en">STACK UP</div><div class="mc-name">UNO 叠叠叠</div><div class="mc-desc">+6/+8/+12 万能叠加牌、每人 3 条命、手牌 28 张进炸弹状态、烫手山芋传炸弹，4 名专属角色满蓝放技能</div><div class="mc-tag">3 命混战 · 新玩法</div></div>`);

rep('char-title',
`    <h2>选择你的角色</h2>
    <div class="mode-sub">每名角色都有专属技能 · 打出普通牌积攒蓝条，蓝条满了就能发动</div>`,
`    <h2 id="charTitle">选择你的角色</h2>
    <div class="mode-sub" id="charSub">每名角色都有专属技能 · 打出普通牌积攒蓝条，蓝条满了就能发动</div>`);

rep('stack-chips',
`  <div id="hammer" title="拖我砸向忘喊UNO的对手">🔨</div>`,
`  <div id="hammer" title="拖我砸向忘喊UNO的对手">🔨</div>
  <div class="stack-chips" id="stackChips">
    <div class="stack-chip bomb" id="myBombChip">💣 炸弹状态 · 手牌已满 28 张</div>
    <div class="stack-chip potato" id="myPotatoChip">🔥 山芋在你手里</div>
  </div>
  <!--__B3__chips__END-->`);

/* ===================== 3. JS：符号表 + 卡牌渲染 ===================== */
rep('symbol',
`const SYMBOL={skip:'⊘',reverse:'⇄',draw2:'+2',wild:'W',wd4:'+4'};`,
`const SYMBOL={skip:'⊘',reverse:'⇄',draw2:'+2',wild:'W',wd4:'+4',wd6:'+6',wd8:'+8',wd12:'+12'};`);

rep('cardhtml',
`  const chosen=c.chosenColor?\` chosen \${c.chosenColor}\`:'';
  const isWild=c.type==='wild'||c.type==='wd4';
  const label=isWild?SYMBOL[c.type]:(c.type==='num'?c.value:SYMBOL[c.type]);
  const sym=(c.type!=='num'&&!isWild)?' sym':'';`,
`  const chosen=c.chosenColor?\` chosen \${c.chosenColor}\`:'';
  const isWild=c.type==='wild'||c.type==='wd4'||c.type==='wd6'||c.type==='wd8'||c.type==='wd12';
  const label=isWild?SYMBOL[c.type]:(c.type==='num'?c.value:SYMBOL[c.type]);
  const sym=((c.type!=='num'&&!isWild)?' sym':'')+((String(label).length>=3)?' long':'');`);

/* ===================== 4. JS：开局 / 模式 / 牌堆 ===================== */
rep('startmatch',
`  gameMode=(mode==='skill')?'skill':'classic';
  myChar=(gameMode==='skill')?(CHARS[char]?char:null):null;
  if(gameMode==='skill'&&!myChar)myChar=pick(Object.keys(CHARS));`,
`  gameMode=(mode==='skill')?'skill':(mode==='stack'?'stack':'classic');
  myChar=(gameMode==='skill')?(CHARS[char]?char:null):(gameMode==='stack'?(STACK_CHARS[char]?char:null):null);
  if(gameMode==='skill'&&!myChar)myChar=pick(Object.keys(CHARS));
  if(gameMode==='stack'&&!myChar)myChar=pick(Object.keys(STACK_CHARS));`);

rep('startgame-deck',
`  cardSeq=0;deck=makeDeck();discard=[];`,
`  cardSeq=0;deck=(gameMode==='stack'?stackDeck():makeDeck());discard=[];
  try{stackClearPotato();}catch(e){}`);

rep('startgame-chars',
`  resetSkillState();
  if(gameMode==='skill'){
    const allChars=Object.keys(CHARS);
    const myC=CHARS[myChar]?myChar:pick(allChars);
    const rest=allChars.filter(k=>k!==myC).sort(()=>Math.random()-.5);
    players.forEach((p,i)=>{p.char=i===0?myC:rest[i-1];p.mana=0;p.shield=0;p.frozen=0;p._skillCast=false;});
    skillPile=buildSkillPile();
  }else{
    players.forEach(p=>{p.char=null;p.mana=0;p.shield=0;p.frozen=0;});
    skillPile=[];
  }`,
`  resetSkillState();
  if(gameMode==='skill'){
    const allChars=Object.keys(CHARS);
    const myC=CHARS[myChar]?myChar:pick(allChars);
    const rest=allChars.filter(k=>k!==myC).sort(()=>Math.random()-.5);
    players.forEach((p,i)=>{p.char=i===0?myC:rest[i-1];p.mana=0;p.shield=0;p.frozen=0;p._skillCast=false;});
    skillPile=buildSkillPile();
  }else if(gameMode==='stack'){
    const allChars=Object.keys(STACK_CHARS);
    const myC=STACK_CHARS[myChar]?myChar:pick(allChars);
    const rest=allChars.filter(k=>k!==myC).sort(()=>Math.random()-.5);
    players.forEach((p,i)=>{p.char=i===0?myC:rest[i-1];p.mana=0;p.shield=0;p.frozen=0;p._skillCast=false;p.lives=STACK_LIVES;p.out=false;p._defusedOnce=false;});
    skillPile=[];
  }else{
    players.forEach(p=>{p.char=null;p.mana=0;p.shield=0;p.frozen=0;});
    skillPile=[];
  }`);

rep('startgame-potato',
`  discard=[top];currentColor=top.color;
  current=0;dir=1;drawStack=0;stackType=null;phase='human';drewThisTurn=false;drawnCardId=null;busy=true;gameOver=false;hinted=null;`,
`  discard=[top];currentColor=top.color;
  if(gameMode==='stack'){stackShufflePotatoIntoDeck(3);}
  current=0;dir=1;drawStack=0;stackType=null;phase='human';drewThisTurn=false;drawnCardId=null;busy=true;gameOver=false;hinted=null;`);

/* ===================== 5. JS：canPlay ===================== */
rep('canplay',
`  if(drawStack>0){return card.type==='wd4'||(card.type==='draw2'&&stackType==='draw2');}
  if(card.type==='skill'){const who=p||players[0];return !card.excl||!!(who&&who.char===card.excl);}
  if(card.type==='wild'||card.type==='wd4')return true;`,
`  if(gameMode==='stack'&&drawStack>0){return isStackAdd(card.type);}
  if(drawStack>0){return card.type==='wd4'||(card.type==='draw2'&&stackType==='draw2');}
  if(card.type==='skill'){const who=p||players[0];return !card.excl||!!(who&&who.char===card.excl);}
  if(card.type==='wild'||card.type==='wd4'||card.type==='wd6'||card.type==='wd8'||card.type==='wd12')return true;`);

/* ===================== 6. JS：onCardClick 万能牌选色 ===================== */
rep('oncardclick',
`  if(c.type==='wild'||c.type==='wd4'){pendingWild={idx,el};$('colorOverlay').classList.add('show');}
  else doPlay(0,idx,null,el);`,
`  if(c.type==='wild'||c.type==='wd4'||c.type==='wd6'||c.type==='wd8'||c.type==='wd12'){pendingWild={idx,el};$('colorOverlay').classList.add('show');}
  else doPlay(0,idx,null,el);`);

/* ===================== 7. JS：doPlay ===================== */
rep('doplay-wild',
`  const isWild=card.type==='wild'||card.type==='wd4';
  const isSkillCard=card.type==='skill';`,
`  const isWild=card.type==='wild'||card.type==='wd4'||card.type==='wd6'||card.type==='wd8'||card.type==='wd12';
  const isSkillCard=card.type==='skill';`);

rep('doplay-mana',
`    if(gameMode==='skill'&&card.type!=='skill'){p.mana=Math.min(MANA_MAX,(p.mana||0)+1);}   // 打出普通牌回蓝
    if(stackBefore>0){
      if(card.type==='draw2')drawStack+=2;else if(card.type==='wd4')drawStack+=4;
      skipNext=true;
    }else{
      if(card.type==='skip')skipNext=true;
      else if(card.type==='reverse')dir*=-1;
      else if(card.type==='draw2'){drawStack=2;stackType='draw2';}
      else if(card.type==='wd4'){drawStack=4;stackType='wd4';}
    }`,
`    if((gameMode==='skill'||gameMode==='stack')&&card.type!=='skill'){   // 打出普通牌回蓝（叠叠叠：囤牌客手牌≥18 翻倍）
      const add=(gameMode==='stack'&&p.char==='hoarder'&&p.hand.length>=18)?2:1;
      p.mana=Math.min(MANA_MAX,(p.mana||0)+add);
    }
    if(stackBefore>0){
      if(card.type==='draw2')drawStack+=2;else if(card.type==='wd4')drawStack+=4;
      else if(card.type==='wd6')drawStack+=6;else if(card.type==='wd8')drawStack+=8;else if(card.type==='wd12')drawStack+=12;
      skipNext=true;
    }else{
      if(card.type==='skip')skipNext=true;
      else if(card.type==='reverse')dir*=-1;
      else if(card.type==='draw2'){drawStack=2;stackType='draw2';}
      else if(card.type==='wd4'){drawStack=4;stackType='wd4';}
      else if(card.type==='wd6'){drawStack=6;stackType='wd6';}
      else if(card.type==='wd8'){drawStack=8;stackType='wd8';}
      else if(card.type==='wd12'){drawStack=12;stackType='wd12';}
    }
    // 叠叠叠：烫手山芋任务完成 → 传给下家
    if(gameMode==='stack'&&potato&&potato.holder===playerIdx&&!p.out&&stackTaskMatch(potato.task,card)){
      stackPassPotato(playerIdx,potato.task,{});
    }`);

rep('doplay-emptyhand',
`    if(p.hand.length===0){try{render();}catch(e){}endRound(playerIdx);busy=false;return;}
    /*__FLIP__emptyhand__END*/`,
`    if(p.hand.length===0){
      if(gameMode==='stack'&&!p.out){
        // 叠叠叠：出完手牌不获胜，重新摸 7 张继续（生存模式）
        toast((p.id===0?'你':p.name)+' 出完了手牌，重新摸 7 张继续！',1800);
        stackDrawN(p,7);render();
        if(skipNext)nextTurn(2);else nextTurn(1);
        const g=gen;setTimeout(()=>beginTurn(g),750);
        return;
      }
      try{render();}catch(e){}endRound(playerIdx);busy=false;return;
    }
    /*__FLIP__emptyhand__END*/`);

/* ===================== 8. JS：nextTurn / beginTurn ===================== */
rep('nextturn',
`function nextTurn(steps=1){current=((current+dir*steps)%4+4)%4;}`,
`function nextTurn(steps=1){
  if(gameMode==='stack'&&players.length){
    for(let s=0;s<steps;s++){
      let guard=0;
      do{current=((current+dir)%4+4)%4;guard++;}while(players[current]&&players[current].out&&guard<8);
    }
    return;
  }
  current=((current+dir*steps)%4+4)%4;
}`);

rep('beginturn-out',
`  busy=false;drewThisTurn=false;drawnCardId=null;stopTurnTimer();
  if(gameMode==='skill'&&players[current]){`,
`  busy=false;drewThisTurn=false;drawnCardId=null;stopTurnTimer();
  if(gameMode==='stack'&&players[current]&&players[current].out){nextTurn();if(stackAliveCount()>1){beginTurn(g);}return;}
  if(gameMode==='skill'&&players[current]){`);

/* ===================== 9. JS：AI ===================== */
rep('aiturn-skill',
`  if(gameMode==='skill'){
    if(p.hand.length>1){let chg=false;for(let i=p.hand.length-1;i>=0;i--){const c=p.hand[i];if(c.type==='skill'&&c.excl&&c.excl!==p.char&&p.hand.length>1){p.hand.splice(i,1);chg=true;}}if(chg)render();}
    if(!p._skillCast&&canCastSkill(current)&&tryAiSkill(p))return;
  }`,
`  if(gameMode==='skill'){
    if(p.hand.length>1){let chg=false;for(let i=p.hand.length-1;i>=0;i--){const c=p.hand[i];if(c.type==='skill'&&c.excl&&c.excl!==p.char&&p.hand.length>1){p.hand.splice(i,1);chg=true;}}if(chg)render();}
    if(!p._skillCast&&canCastSkill(current)&&tryAiSkill(p))return;
  }
  if(gameMode==='stack'){
    if(!p._skillCast&&canCastSkill(current)&&tryAiSkill(p))return;
  }`);

rep('aiturn-score',
`    const score=x=>{const c=x.c;let s;
      if(drawStack>0)return c.type==='wd4'?100:80;
      if(diff===0){
        // 轻松：数字牌优先，功能牌大幅降权，且带大随机让电脑“犯错”
        if(c.type==='skill')s=30;
        else if(c.type==='wd4')s=18;else if(c.type==='draw2')s=24;else if(c.type==='skip')s=26;
        else if(c.type==='reverse')s=28;else if(c.type==='wild')s=30;else s=70+(9-c.value);
        return s+Math.random()*40;
      }
      if(c.type==='skill')return 95;
      if(c.type==='wd4')s=90;else if(c.type==='draw2')s=80;else if(c.type==='skip')s=70;
      else if(c.type==='reverse')s=60;else if(c.type==='wild')s=50;else s=10+(9-c.value);
      if(p.hand.length<=2&&c.type==='num')s+=25;return s+Math.random()*8;};`,
`    const score=x=>{const c=x.c;let s;
      if(gameMode==='stack'&&potato&&potato.holder===p.id&&stackTaskMatch(potato.task,c))return 500;
      if(drawStack>0)return isStackAdd(c.type)?100:80;
      if(diff===0){
        // 轻松：数字牌优先，功能牌大幅降权，且带大随机让电脑“犯错”
        if(c.type==='skill')s=30;
        else if(c.type==='wd4'||c.type==='wd6'||c.type==='wd8'||c.type==='wd12')s=18;else if(c.type==='draw2')s=24;else if(c.type==='skip')s=26;
        else if(c.type==='reverse')s=28;else if(c.type==='wild')s=30;else s=70+(9-c.value);
        return s+Math.random()*40;
      }
      if(c.type==='skill')return 95;
      if(c.type==='wd4'||c.type==='wd6'||c.type==='wd8'||c.type==='wd12')s=90;else if(c.type==='draw2')s=80;else if(c.type==='skip')s=70;
      else if(c.type==='reverse')s=60;else if(c.type==='wild')s=50;else s=10+(9-c.value);
      if(p.hand.length<=2&&c.type==='num')s+=25;return s+Math.random()*8;};`);

rep('aiturn-color',
`    const color=(pick.c.type==='wild'||pick.c.type==='wd4'||pick.c.type==='skill')?aiChooseColor(p):null;
    doPlay(current,pick.i,color,null);
  }else{`,
`    const color=(isStackWild(pick.c.type)||pick.c.type==='skill')?aiChooseColor(p):null;
    doPlay(current,pick.i,color,null);
  }else{`);

rep('aiturn-drawstack',
`      for(let i=0;i<n;i++)p.hand.push(deck.pop());
      maybeBonusSkillCard(p);
      toast(\`\${p.name} 抽了 \${n} 张\`);SND.drawMany(n);say(current,pick(LINES.hurt),2000);render();
      setTimeout(()=>{nextTurn();beginTurn(g);},950);`,
`      if(gameMode==='stack'){stackDrawN(p,n);}
      else{for(let i=0;i<n;i++)p.hand.push(deck.pop());}
      maybeBonusSkillCard(p);
      toast(\`\${p.name} 抽了 \${n} 张\`);SND.drawMany(n);say(current,pick(LINES.hurt),2000);render();
      setTimeout(()=>{nextTurn();beginTurn(g);},950);`);

rep('aiturn-single',
`      const c=deck.pop();p.hand.push(c);toast(\`\${p.name} 抽了一张\`);SND.draw();if(Math.random()<.4)say(current,pick(LINES.draw));
      maybeBonusSkillCard(p);render();
      setTimeout(()=>{if(g!==undefined&&g!==gen)return;
        const idx=p.hand.findIndex(x=>canPlay(x,p));
        if(idx>=0){const card=p.hand[idx];const color=(card.type==='wild'||card.type==='wd4'||card.type==='skill')?aiChooseColor(p):null;doPlay(current,idx,color,null);}
        else{nextTurn();beginTurn(g);}},950);`,
`      if(gameMode==='stack'){stackDrawN(p,1);}
      else{const c=deck.pop();p.hand.push(c);}
      toast(\`\${p.name} 抽了一张\`);SND.draw();if(Math.random()<.4)say(current,pick(LINES.draw));
      maybeBonusSkillCard(p);render();
      setTimeout(()=>{if(g!==undefined&&g!==gen)return;
        const idx=p.hand.findIndex(x=>canPlay(x,p));
        if(idx>=0){const card=p.hand[idx];const color=(isStackWild(card.type)||card.type==='skill')?aiChooseColor(p):null;doPlay(current,idx,color,null);}
        else{nextTurn();beginTurn(g);}},950);`);

/* ===================== 10. JS：玩家抽牌（drawPile + autoDrawEnd） ===================== */
rep('drawpile-stack',
`    deckRefill();
    for(let i=0;i<n;i++)players[0].hand.push(deck.pop());
    maybeBonusSkillCard(players[0]);
    SND.drawMany(n);toast(\`抽了 \${n} 张牌\`);busy=true;render();
    setTimeout(()=>{nextTurn();beginTurn(gen);},560);return;
  }
  deckRefill();const c=deck.pop();c._skin=players[0].skin||'classic';
  drewThisTurn=true;drawnCardId=c.id;SND.draw();
  const bonus=maybeBonusSkillCard(players[0]);
  busy=true;
  // ★ 一张牌用到底：先把手牌节点渲染到最终位置，再用 FLIP 让同一节点从牌堆飞入
  players[0].hand.push(c);render();`,
`    deckRefill();
    if(gameMode==='stack'){stackDrawN(players[0],n);}
    else{for(let i=0;i<n;i++)players[0].hand.push(deck.pop());}
    maybeBonusSkillCard(players[0]);
    SND.drawMany(n);toast(\`抽了 \${n} 张牌\`);busy=true;render();
    setTimeout(()=>{nextTurn();beginTurn(gen);},560);return;
  }
  deckRefill();
  let c=null;
  if(gameMode==='stack'){
    const dn=(players[0].char==='hoarder')?2:1;           // 囤牌客每回合多摸 1 张
    const got=stackDrawN(players[0],dn);c=got[0]||null;
    if(!c){busy=true;render();toast('🔥 抽到烫手山芋！',1400);setTimeout(()=>{if(gameOver)return;nextTurn();beginTurn(gen);},1100);return;}
  }else{c=deck.pop();}
  c._skin=players[0].skin||'classic';
  drewThisTurn=true;drawnCardId=c.id;SND.draw();
  const bonus=maybeBonusSkillCard(players[0]);
  busy=true;
  // ★ 一张牌用到底：先把手牌节点渲染到最终位置，再用 FLIP 让同一节点从牌堆飞入
  if(gameMode!=='stack')players[0].hand.push(c);render();`);

rep('autodraw-stack',
`    deckRefill();for(let i=0;i<n;i++)players[0].hand.push(deck.pop());
    maybeBonusSkillCard(players[0]);SND.drawMany(n);toast(\`超时 · 自动抽了 \${n} 张牌\`);busy=true;render();
    setTimeout(()=>{nextTurn();beginTurn(gen);},560);return;
  }
  deckRefill();const c=deck.pop();
  if(c){c._skin=players[0].skin||'classic';players[0].hand.push(c);}
  drewThisTurn=true;drawnCardId=c?c.id:null;SND.draw();maybeBonusSkillCard(players[0]);
  busy=true;render();`,
`    deckRefill();
    if(gameMode==='stack'){stackDrawN(players[0],n);}
    else{for(let i=0;i<n;i++)players[0].hand.push(deck.pop());}
    maybeBonusSkillCard(players[0]);SND.drawMany(n);toast(\`超时 · 自动抽了 \${n} 张牌\`);busy=true;render();
    setTimeout(()=>{nextTurn();beginTurn(gen);},560);return;
  }
  deckRefill();
  let c=null;
  if(gameMode==='stack'){const got=stackDrawN(players[0],1);c=got[0]||null;}
  else{c=deck.pop();if(c){c._skin=players[0].skin||'classic';players[0].hand.push(c);}}
  if(gameMode==='stack'&&!c){busy=true;render();toast('🔥 超时摸到烫手山芋！',1400);setTimeout(()=>{if(gameOver)return;nextTurn();beginTurn(gen);},1000);return;}
  drewThisTurn=true;drawnCardId=c?c.id:null;SND.draw();maybeBonusSkillCard(players[0]);
  busy=true;render();`);

/* ===================== 11. JS：render（命数 / 炸弹 / 山芋 / 淘汰） ===================== */
rep('render-opp',
`    el.querySelector('.pcount').textContent=p.hand.length+' 张';
    el.classList.toggle('active',current===p.id&&!gameOver);`,
`    el.querySelector('.pcount').textContent=(gameMode==='stack'?('❤'.repeat(Math.max(0,p.lives||0))+' '):'')+p.hand.length+' 张'+(gameMode==='stack'&&p.hand.length>=STACK_HAND_MAX?' 💣':'');
    el.classList.toggle('active',current===p.id&&!gameOver);
    el.classList.toggle('out',!!(gameMode==='stack'&&p.out));
    if(gameMode==='stack'){
      let pm=el.querySelector('.potato-mark');if(!pm){pm=document.createElement('div');pm.className='potato-mark';pm.textContent='🔥';el.appendChild(pm);}
      pm.style.display=(potato&&potato.holder===p.id&&!p.out)?'block':'none';
    }`);

rep('render-me',
`    const mc=$('myCount');const mct=players[0].hand.length+' 张';if(mc.textContent!==mct)mc.textContent=mct;`,
`    const mc=$('myCount');const mct=(gameMode==='stack'?('❤'.repeat(Math.max(0,players[0].lives||0))+' '):'')+players[0].hand.length+' 张'+(gameMode==='stack'&&players[0].hand.length>=STACK_HAND_MAX?' 💣':'');if(mc.textContent!==mct)mc.textContent=mct;
    $('meInfo').classList.toggle('out',!!(gameMode==='stack'&&players[0].out));`);

rep('render-stackui',
`  $('passBtn').style.display=(phase==='human'&&drewThisTurn&&!busy)?'block':'none';
  renderSkillHUD();`,
`  $('passBtn').style.display=(phase==='human'&&drewThisTurn&&!busy)?'block':'none';
  renderSkillHUD();
  try{renderStackUI();}catch(e){}`);

/* ===================== 12. JS：技能系统兼容 stack ===================== */
rep('canCast',
`function canCastSkill(who){
  if(gameMode!=='skill'||gameOver)return false;
  const p=players[who];if(!p||!p.char)return false;
  const ch=CHARS[p.char];if(!ch)return false;
  return (p.mana||0)>=ch.cost;
}`,
`function canCastSkill(who){
  if((gameMode!=='skill'&&gameMode!=='stack')||gameOver)return false;
  const p=players[who];if(!p||!p.char||p.out)return false;
  const ch=(gameMode==='stack'?STACK_CHARS:CHARS)[p.char];if(!ch)return false;
  return (p.mana||0)>=ch.cost;
}`);

rep('trycast',
`  const p=players[0],ch=CHARS[p.char];if(!ch)return;
  if(pendingSkillTarget){cancelSkillTarget();hint('已取消选目标');render();return;}
  if((p.mana||0)<ch.cost){toast('蓝条不足：打出普通牌可以回复蓝条（当前 '+p.mana+'/'+ch.cost+'）');return;}`,
`  const p=players[0],ch=(gameMode==='stack'?STACK_CHARS:CHARS)[p.char];if(!ch)return;
  if(pendingSkillTarget){cancelSkillTarget();hint('已取消选目标');render();return;}
  if(ch.skill==='stackDefuse'&&!(potato&&potato.holder===0)){toast('山芋不在你手里，暂时不用拆弹');return;}
  if((p.mana||0)<ch.cost){toast('蓝条不足：打出普通牌可以回复蓝条（当前 '+p.mana+'/'+ch.cost+'）');return;}`);

rep('castchar',
`function castCharSkill(who,targetIdx){
  const p=players[who];if(!p||!p.char)return;
  const ch=CHARS[p.char];if((p.mana||0)<ch.cost)return;`,
`function castCharSkill(who,targetIdx){
  const p=players[who];if(!p||!p.char)return;
  const ch=(gameMode==='stack'?STACK_CHARS:CHARS)[p.char];if(!ch||(p.mana||0)<ch.cost)return;`);

rep('castchar-dispatch',
`  if(ch.skill==='stealSkill')skillStealSkill(who,targetIdx,1,'self');
  else if(ch.skill==='freeze1')skillFreeze(targetIdx,1);
  else if(ch.skill==='shield')skillShield(who);
  else if(ch.skill==='peek3')skillPeek(who,targetIdx,3);
  render();`,
`  if(ch.skill==='stealSkill')skillStealSkill(who,targetIdx,1,'self');
  else if(ch.skill==='freeze1')skillFreeze(targetIdx,1);
  else if(ch.skill==='shield')skillShield(who);
  else if(ch.skill==='peek3')skillPeek(who,targetIdx,3);
  else if(ch.skill==='stackDetonate')stackSkillDetonate(who,targetIdx);
  else if(ch.skill==='stackDefuse')stackSkillDefuse(who);
  else if(ch.skill==='stackHoard')stackSkillHoard(who);
  else if(ch.skill==='stackTrouble')stackSkillTrouble(who,targetIdx);
  render();`);

rep('renderhud',
`  if(gameMode!=='skill'||!players.length||phase==='menu'||phase==='over'){
    if(hud&&hud._sig!=='off'){hud.style.display='none';hud.innerHTML='';hud._sig='off';}
    [1,2,3].forEach(i=>{const oc=$('opp'+i)&&$('opp'+i).querySelector('.opp-char');if(oc&&oc.style.display!=='none')oc.style.display='none';});
    document.querySelectorAll('.skill-target').forEach(e=>e.classList.remove('skill-target'));
    return;
  }
  const p=players[0],ch=CHARS[p.char];`,
`  if((gameMode!=='skill'&&gameMode!=='stack')||!players.length||phase==='menu'||phase==='over'){
    if(hud&&hud._sig!=='off'){hud.style.display='none';hud.innerHTML='';hud._sig='off';}
    [1,2,3].forEach(i=>{const oc=$('opp'+i)&&$('opp'+i).querySelector('.opp-char');if(oc&&oc.style.display!=='none')oc.style.display='none';});
    document.querySelectorAll('.skill-target').forEach(e=>e.classList.remove('skill-target'));
    return;
  }
  const table=(gameMode==='stack'?STACK_CHARS:CHARS);
  const p=players[0],ch=table[p.char];`);

rep('renderhud-opp',
`    const c2=CHARS[pp.char];
    const osig=[pp.char||'',pp.mana||0,pp.shield?1:0,pp.frozen||0].join('¦');`,
`    const c2=table[pp.char];
    const osig=[pp.char||'',pp.mana||0,pp.shield?1:0,pp.frozen||0].join('¦');`);

rep('renderhud-target',
`      av.onclick=()=>{if(gameMode==='skill'&&pendingSkillTarget&&phase==='human'&&!busy&&!gameOver)castCharSkill(pendingSkillTarget.who,pp.id);};`,
`      av.onclick=()=>{if((gameMode==='skill'||gameMode==='stack')&&pendingSkillTarget&&phase==='human'&&!busy&&!gameOver&&!pp.out)castCharSkill(pendingSkillTarget.who,pp.id);};`);

rep('tryaiskill',
`function tryAiSkill(p){
  const ch=CHARS[p.char];if(!ch||(p.mana||0)<ch.cost)return false;
  let target=nextPlayerIdx(p.id);
  if(ch.skill==='stealSkill'){`,
`function tryAiSkill(p){
  const ch=(gameMode==='stack'?STACK_CHARS:CHARS)[p.char];if(!ch||(p.mana||0)<ch.cost)return false;
  let target=nextPlayerIdx(p.id);
  if(gameMode==='stack'){
    if(ch.skill==='stackDetonate'){
      if(potato&&potato.holder!==p.id&&players[potato.holder]&&!players[potato.holder].out)target=potato.holder;
      else target=[0,1,2,3].find(i=>i!==p.id&&players[i]&&!players[i].out);
      if(target===undefined)return false;
    }else if(ch.skill==='stackDefuse'){
      if(!(potato&&potato.holder===p.id))return false;
    }else if(ch.skill==='stackHoard'){
      if(p.hand.length>=STACK_HAND_MAX-1)return false;
    }else if(ch.skill==='stackTrouble'){
      let best=-1,bv=-1;[0,1,2,3].forEach(i=>{if(i!==p.id&&players[i]&&!players[i].out){const v=players[i].hand.length;if(v>bv){bv=v;best=i;}}});
      if(best<0)return false;target=best;
    }
  }
  if(ch.skill==='stealSkill'){`);

/* ===================== 13. JS：选角（技能 / 叠叠叠） ===================== */
rep('charselect',
`function renderCharSelect(){
  const g=$('charGrid');if(!g)return;
  g.innerHTML=Object.keys(CHARS).map(id=>{const c=CHARS[id];return \`<div class="char-card" data-char="\${id}">
    <div class="cc-ico">\${c.icon}</div>
    <div class="cc-name">\${c.name}</div><div class="cc-title">\${c.title}</div>
    <div class="cc-skill"><b>\${c.skillIcon} \${c.skillName}</b><small>耗 \${c.cost} 蓝 · \${c.target?'需选目标':'自动打下家'}</small></div>
    <div class="cc-desc">\${c.desc}</div>
    <div class="cc-pick">选择</div></div>\`;}).join('');
  g.querySelectorAll('.char-card').forEach(el=>el.onclick=()=>{
    const id=el.dataset.char;$('charOverlay').classList.remove('show');startMatch('skill',id);
  });
}`,
`function renderCharSelect(mode){
  const isStack=mode==='stack';
  const table=isStack?STACK_CHARS:CHARS;
  const g=$('charGrid');if(!g)return;
  if($('charTitle'))$('charTitle').textContent=isStack?'选择叠叠叠角色':'选择你的角色';
  if($('charSub'))$('charSub').textContent=isStack?'3 条命 · +6/+8/+12 叠加 · 烫手山芋传炸弹 · 打出普通牌攒蓝放技能':'每名角色都有专属技能 · 打出普通牌积攒蓝条，蓝条满了就能发动';
  g.innerHTML=Object.keys(table).map(id=>{const c=table[id];return \`<div class="char-card" data-char="\${id}" style="--c1:\${c.c1};--c2:\${c.c2};--cg:\${c.cg}">
    <div class="cc-ico">\${c.icon}</div>
    <div class="cc-name">\${c.name}</div><div class="cc-title">\${c.title}</div>
    <div class="cc-skill"><b>\${c.skillIcon} \${c.skillName}</b><small>耗 \${c.cost} 蓝 · \${c.target?'需选目标':'直接发动'}</small></div>
    <div class="cc-desc">\${c.desc}</div>
    <div class="cc-pick">选择</div></div>\`;}).join('');
  g.querySelectorAll('.char-card').forEach(el=>el.onclick=()=>{
    const id=el.dataset.char;$('charOverlay').classList.remove('show');startMatch(isStack?'stack':'skill',id);
  });
}`);

rep('mode-handlers',
`$('modeSkill').onclick=()=>{$('modeOverlay').classList.remove('show');renderCharSelect();$('charOverlay').classList.add('show');};`,
`$('modeSkill').onclick=()=>{$('modeOverlay').classList.remove('show');renderCharSelect('skill');$('charOverlay').classList.add('show');};`);

rep('modestack-handler',
`if($('modeStack'))$('modeStack').onclick=()=>{toast('🃏 UNO 叠叠叠 正在开发中（B3 上线），敬请期待');};`,
`if($('modeStack'))$('modeStack').onclick=()=>{$('modeOverlay').classList.remove('show');renderCharSelect('stack');$('charOverlay').classList.add('show');};`);

/* ===================== 14. JS：结算 & 退出清理 ===================== */
rep('endround-vals',
`  stopTurnTimer();autoPlay=false;updateAutoBadge();
  resetUno();hideHint();$('devWinBtn').style.display='none';
  const vals={wd4:50,wild:50,skip:20,reverse:20,draw2:20,skill:20};let total=0;`,
`  stopTurnTimer();autoPlay=false;updateAutoBadge();
  try{stackClearPotato();}catch(e){}
  resetUno();hideHint();$('devWinBtn').style.display='none';
  const vals={wd4:50,wild:50,skip:20,reverse:20,draw2:20,skill:20,wd6:60,wd8:80,wd12:120,potato:0};let total=0;`);

rep('exit-clear',
`  busy=false;gameOver=false;phase='menu';hinted=null;stopTurnTimer();autoPlay=false;updateAutoBadge();turnTimeoutCount=0;`,
`  busy=false;gameOver=false;phase='menu';hinted=null;stopTurnTimer();autoPlay=false;updateAutoBadge();turnTimeoutCount=0;try{stackClearPotato();}catch(e){}`);

/* ===================== 15. JS：叠叠叠核心模块（插在「适配」之前） ===================== */
rep('stack-module',
`/* ============ 适配 ============ */`,
`/* ============ B3：UNO 叠叠叠（3 命 · 叠牌 · 烫手山芋 · 4 角色） ============ */
const STACK_CHARS={
  detonator:{name:'引爆师',icon:'💣',title:'炸弹专家',skill:'stackDetonate',skillName:'引爆',skillIcon:'💥',cost:3,target:true,c1:'#b8322a',c2:'#3e0c08',cg:'255,110,90',desc:'指定一名对手：山芋立刻跳到他手里，且他的倒计时 -3 秒（没有山芋就新触发一个给他）'},
  defuser:{name:'拆弹手',icon:'🧯',title:'拆弹专家',skill:'stackDefuse',skillName:'拆弹',skillIcon:'✂️',cost:2,target:false,c1:'#2f78c4',c2:'#0e2a52',cg:'110,190,255',desc:'满蓝直接完成当前任务并把山芋传给下家（不用出对应牌）；每局第一次接到山芋自动完成'},
  hoarder:{name:'囤牌客',icon:'🎒',title:'囤牌大户',skill:'stackHoard',skillName:'囤牌',skillIcon:'📦',cost:2,target:false,c1:'#b06a20',c2:'#3e1e06',cg:'255,170,80',desc:'满蓝立刻摸 2 张牌；手牌 ≥18 张时蓝条获取翻倍，且摸牌多摸 1 张'},
  troublemaker:{name:'搅局者',icon:'😈',title:'搅局专家',skill:'stackTrouble',skillName:'浑水摸鱼',skillIcon:'🃏',cost:3,target:true,c1:'#7a3fc0',c2:'#2e1050',cg:'200,120,255',desc:'指定一名对手：塞给他 2 张牌；若因此达到 28 张立刻进入炸弹状态'}
};
const STACK_LIVES=3, STACK_HAND_MAX=28;
const STACK_COLOR_CN={red:'红色',yellow:'黄色',blue:'蓝色',green:'绿色'};
let potato=null, potatoTimer=null;

function isStackAdd(t){return t==='draw2'||t==='wd4'||t==='wd6'||t==='wd8'||t==='wd12';}
function isStackWild(t){return t==='wild'||t==='wd4'||t==='wd6'||t==='wd8'||t==='wd12';}
function stackAlive(){return players.filter(p=>p&&!p.out);}
function stackAliveCount(){return stackAlive().length;}
function stackNextAlive(from,step){
  let idx=from;
  for(let s=0;s<(step||1);s++){
    let guard=0;
    do{idx=((idx+dir)%4+4)%4;guard++;}while(players[idx]&&players[idx].out&&guard<8);
  }
  return idx;
}
function stackDeck(){
  const d=[];const add=(color,type,value)=>d.push({id:cardSeq++,color,type,value});
  COLORS.forEach(c=>{add(c,'num',0);for(let n=1;n<=9;n++){add(c,'num',n);add(c,'num',n);}
    add(c,'skip');add(c,'skip');add(c,'reverse');add(c,'reverse');
    add(c,'draw2');add(c,'draw2');add(c,'draw2');});          // +2 概率提高
  for(let i=0;i<4;i++)add('wild','wild');
  for(let i=0;i<4;i++)add('wild','wd4');                      // +4 概率提高
  for(let i=0;i<2;i++){add('wild','wd6');add('wild','wd8');}
  add('wild','wd12');
  for(let i=d.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[d[i],d[j]]=[d[j],d[i]];}
  return d;
}
function stackShufflePotatoIntoDeck(n){
  for(let i=0;i<(n||1);i++){const c={id:cardSeq++,color:'potato',type:'potato'};const at=Math.floor(Math.random()*(deck.length+1));deck.splice(at,0,c);}
}
/* —— 山芋任务 —— */
function stackNewTask(){
  const r=Math.random();
  if(r<0.40){const c=pick(COLORS);return {kind:'color',color:c,text:'打出一张'+STACK_COLOR_CN[c]+'手牌'};}
  if(r<0.70){const v=1+Math.floor(Math.random()*9);return {kind:'value',value:v,text:'打出一张数字 '+v+' 的手牌'};}
  if(r<0.90)return {kind:'action',text:'打出一张功能牌（跳过 / 反转 / +2）'};
  return {kind:'wild',text:'打出一张万能牌（万能 / +4 / +6 / +8 / +12）'};
}
function stackTaskMatch(task,card){
  if(!task||!card)return false;
  if(task.kind==='color')return card.type!=='wild'&&card.type!=='potato'&&card.color===task.color;
  if(task.kind==='value')return card.type==='num'&&card.value===task.value;
  if(task.kind==='action')return card.type==='skip'||card.type==='reverse'||card.type==='draw2';
  if(task.kind==='wild')return isStackWild(card.type);
  return false;
}
/* —— 山芋生命周期 —— */
function stackClearPotato(){if(potatoTimer){clearTimeout(potatoTimer);potatoTimer=null;}potato=null;}
function stackGivePotato(toIdx,task,opts){
  opts=opts||{};
  const p=players[toIdx];if(!p||p.out||gameOver)return;
  if(potatoTimer){clearTimeout(potatoTimer);potatoTimer=null;}
  const passes=potato?((potato.passes||0)+1):0;
  let dur=5000+Math.random()*15000+passes*1000-(opts.shorten||0);
  dur=Math.max(3000,dur);
  const t=task||stackNewTask();
  potato={holder:toIdx,task:t,passes:passes,deadline:Date.now()+dur};
  const nm=p.id===0?'你':p.name;
  if(p.id===0){toast('🔥 山芋在你手里！任务：'+t.text+'（完成后传给下家）',2600);}
  else{toast('🔥 山芋传给了 '+nm+' · 任务：'+t.text,1800);}
  try{SND.toss&&SND.toss();}catch(e){}
  const g=gen;
  potatoTimer=setTimeout(()=>{
    potatoTimer=null;
    if(g!==gen||gameOver||!potato||potato.holder!==toIdx)return;
    stackPotatoExplode(toIdx);
  },dur);
  // 拆弹手被动：每局第一次接到山芋自动完成本次任务
  if(p.char==='defuser'&&!p._defusedOnce&&!opts._auto){
    p._defusedOnce=true;
    toast('✂️ 拆弹手被动：自动完成本次任务，山芋传给下家！',1900);
    setTimeout(()=>{if(g===gen&&!gameOver&&potato&&potato.holder===toIdx)stackPassPotato(toIdx,t,{_auto:1});},800);
  }
  render();
}
function stackPassPotato(fromIdx,task,opts){
  if(!potato||potato.holder!==fromIdx||gameOver)return;
  const nx=stackNextAlive(fromIdx,1);
  if(nx===fromIdx)return;   // 只剩自己，不传
  stackGivePotato(nx,task||potato.task,opts||{});
}
function stackPotatoExplode(holderIdx){
  const p=players[holderIdx];if(!p)return;
  stackClearPotato();
  toast('💥 山芋在 '+(p.id===0?'你':p.name)+' 手里爆炸了！',2200);
  try{SND.toss&&SND.toss();}catch(e){}
  stackLoseLife(holderIdx,'山芋爆炸');
  if(gameMode==='stack'&&!gameOver&&!p.out)stackShufflePotatoIntoDeck(1);   // 洗回牌堆，稍后重新出现
  render();
}
function stackLoseLife(idx,reason){
  if(gameMode!=='stack')return;
  const p=players[idx];if(!p||p.out)return;
  p.lives=Math.max(0,(p.lives||0)-1);
  p.mana=Math.min(MANA_MAX,(p.mana||0)+1);   // 逆风也能涨蓝
  toast('💔 '+(p.id===0?'你':p.name)+' '+(reason||'扣 1 命')+'！剩余 '+p.lives+' 命',2200);
  if(p.id===0)say(0,pick(['不是吧…','我命休矣','还能抢救一下']));
  try{SND.error&&SND.error();}catch(e){}
  if(p.lives<=0){stackEliminate(idx);}
  else if(p.hand.length>STACK_HAND_MAX){stackTrimHand(p);}
  render();
}
function stackEliminate(idx){
  const p=players[idx];if(!p||p.out)return;
  p.out=true;
  toast('☠️ '+(p.id===0?'你':p.name)+' 被淘汰了！',2200);
  if(potato&&potato.holder===idx){stackClearPotato();stackShufflePotatoIntoDeck(1);}
  const alive=stackAlive();
  if(alive.length<=1){
    const w=alive[0]||players[0];
    const g=gen;setTimeout(()=>{if(g===gen&&!gameOver)endRound(w.id);},900);
    return;
  }
  if(current===idx&&!gameOver){const g=gen;setTimeout(()=>{if(g!==gen||gameOver)return;nextTurn();beginTurn(g);},700);}
}
function stackTrimHand(p){
  if(gameMode!=='stack'||p.hand.length<=STACK_HAND_MAX)return;
  const over=p.hand.length-STACK_HAND_MAX;
  p.hand.splice(STACK_HAND_MAX,over);            // 先砍回 28
  const cut=Math.min(5,p.hand.length);
  if(cut>0)p.hand.splice(p.hand.length-cut,cut);  // 再从最后 5 张里丢 5 张缓冲
  if(p.id===0)toast('💣 手牌超线：已砍回 28 并丢掉最后 5 张缓冲（现 '+p.hand.length+' 张）',2400);
}
function stackDrawN(p,n){
  if(!p||p.out)return [];
  const got=[];let pot=false;
  for(let i=0;i<n;i++){
    deckRefill();const c=deck.pop();if(!c)break;
    if(c.type==='potato'){pot=true;continue;}
    c._skin=p.skin||'classic';p.hand.push(c);got.push(c);
  }
  if(p.hand.length>STACK_HAND_MAX)stackTrimHand(p);
  if(pot&&!gameOver)stackGivePotato(p.id,stackNewTask(),{});
  return got;
}
/* —— 叠叠叠技能 —— */
function stackSkillDetonate(who,targetIdx){
  const t=players[targetIdx];if(!t||t.out)return;
  toast('💣 '+(players[who].id===0?'你':players[who].name)+' 发动「引爆」：山芋跳向 '+(t.id===0?'你':t.name)+'！',1900);
  stackGivePotato(targetIdx,potato?potato.task:stackNewTask(),{shorten:3000});
  try{SND.skill&&SND.skill('freeze');}catch(e){}
}
function stackSkillDefuse(who){
  const p=players[who];if(!p)return;
  if(!(potato&&potato.holder===p.id)){toast('山芋不在你手里，无法拆弹');return;}
  toast('✂️ '+(p.id===0?'你':p.name)+' 发动「拆弹」：任务直接完成！',1800);
  stackPassPotato(who,potato.task,{});
  try{SND.skill&&SND.skill('shield');}catch(e){}
}
function stackSkillHoard(who){
  const p=players[who];if(!p)return;
  toast('📦 '+(p.id===0?'你':p.name)+' 发动「囤牌」：摸 2 张牌',1600);
  stackDrawN(p,2);render();
}
function stackSkillTrouble(who,targetIdx){
  const t=players[targetIdx];if(!t||t.out)return;
  toast('😈 '+(players[who].id===0?'你':players[who].name)+' 发动「浑水摸鱼」：塞给 '+(t.id===0?'你':t.name)+' 2 张牌',1900);
  stackDrawN(t,2);
  if(t.hand.length>=STACK_HAND_MAX)toast('💣 '+(t.id===0?'你':t.name)+' 手牌达到 28 张，进入炸弹状态！',1900);
  render();
}
/* —— 叠叠叠 UI —— */
function renderStackUI(){
  const wrap=$('stackChips');if(!wrap)return;
  if(gameMode!=='stack'||!players.length||phase==='menu'||phase==='over'){wrap.style.display='none';return;}
  wrap.style.display='flex';
  const me=players[0];
  const bomb=$('myBombChip');if(bomb)bomb.style.display=(me&&me.hand.length>=STACK_HAND_MAX&&!me.out)?'flex':'none';
  const pc=$('myPotatoChip');
  if(pc){
    if(potato&&potato.holder===0&&me&&!me.out){pc.style.display='flex';pc.textContent='🔥 山芋在你手里 · 任务：'+potato.task.text+'（完成后传给下家）';}
    else pc.style.display='none';
  }
}
/*__B3__stack-module__END*/

/* ============ 适配 ============ */`);

s = s.replace(/window\.__BUILD__='[^']*'/, "window.__BUILD__='2026-12-26.2300'");
console.log('OK 版本号 -> 2026-12-26.2300');
fs.writeFileSync(F, s, 'utf8');
console.log('DONE', n);
