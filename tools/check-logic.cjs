/* 离线回归：v2746 规则逻辑修复（AI 摸牌只打刚摸的牌、跨洗牌抽满、最后一张 +2/+4 下家吃罚牌、+2 叠加不跳过下家） */
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

async function main() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.context().setOffline(true);
    await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href);

    const out = await page.evaluate(async () => {
      SAVE.tutGameDone = true;
      SAVE.quality = 2;
      dealOpening = () => {};
      BGM.start = () => {};
      flyOut = (c, el, d, finish) => { finish && finish(); };
      flyIn = (c, cb) => { cb && cb(); };
      const mk = (id, color, type, value) => ({ id, color, type, value: value == null ? null : value });
      const setup = () => {
        gameMode = 'classic';
        startGame();
        busy = false;
        gameOver = false;
        clearTimeout(unoTimer);
        clearTimeout(aiForgetTimer);
        stopTurnTimer();
        resetUno();
        return { gen };
      };

      // 1) AI 摸牌：只打刚摸到的那张，不受玩家全局 drawnCardId 串台影响
      let g = setup().gen;
      discard = [mk(9000, 'red', 'num', 5)];
      currentColor = 'red';
      drawStack = 0; stackType = null;
      current = 1; phase = 'ai'; busy = false;
      players[1].hand = [mk(8001, 'blue', 'num', 3), mk(8002, 'green', 'num', 4)];
      deck = [mk(7001, 'red', 'num', 2)];
      drawnCardId = players[0].hand[0].id;   // 故意制造全局串台
      aiTurn(g);
      await new Promise(r => setTimeout(r, 1200));   // AI 摸牌后有 950ms 节奏延迟
      const aiDrewPlayed = discard.at(-1).id === 7001 && !players[1].hand.some(c => c.id === 7001) && players[1].hand.length === 2;

      // 2) 罚牌远超剩余牌堆：跨洗牌抽满且绝不出现 undefined
      g = setup();
      current = 0; phase = 'human'; busy = false;
      deck = [mk(6001, 'red', 'num', 1), mk(6002, 'blue', 'num', 2)];
      discard = [mk(6100, 'green', 'num', 3), mk(6101, 'yellow', 'num', 4), mk(6102, 'red', 'num', 6)];
      currentColor = 'red';
      const beforePen = players[1].hand.length;
      penalize(1, 12, '测试罚牌');
      const afterPen = players[1].hand.slice(beforePen);
      const penaltyFull = afterPen.length === 12 && afterPen.every(c => c && Number.isInteger(c.id) && typeof c.type === 'string');

      // 3) 最后一张是 +2：下家照样吃罚牌并计入结算
      g = setup();
      current = 0; dir = 1; phase = 'human'; busy = false; gameOver = false;
      discard = [mk(9001, 'red', 'num', 5)];
      currentColor = 'red'; drawStack = 0; stackType = null;
      players[0].hand = [mk(9101, 'red', 'draw2')];
      const beforeLast = players[1].hand.length;
      doPlay(0, 0, null, document.querySelector('#hand .card'));
      const lastDraw2 = gameOver === true && players[1].hand.length === beforeLast + 2 && drawStack === 0 && $('winnerText').textContent.includes('你赢了');

      // 4) 回归：+2 叠加接牌后轮到下家决定继续叠或吃，不能跳过下家
      g = setup();
      current = 0; dir = 1; phase = 'human'; busy = false; gameOver = false;
      discard = [mk(9300, 'red', 'draw2')];
      currentColor = 'red'; drawStack = 2; stackType = 'draw2';
      players[0].hand = [mk(9301, 'blue', 'draw2'), mk(9302, 'green', 'num', 1)];
      doPlay(0, 0, null, document.querySelector('#hand .card'));
      const stackNoSkip = drawStack === 4 && current === 1 && stackType === 'draw2';

      // 5) 叠叠叠：山芋任务必须同时满足 UNO 跟牌规则，不能「上家蓝5、任务黄6」
      g = setup().gen;
      gameMode = 'stack';
      discard = [mk(9400, 'blue', 'num', 5)];
      currentColor = 'blue'; drawStack = 0; stackType = null;
      current = 0; phase = 'human'; busy = false; gameOver = false;
      players[0].hand = [mk(9401, 'yellow', 'num', 6), mk(9402, 'blue', 'num', 5)];
      potato = { holder: 0, task: { kind: 'color', color: 'yellow', text: '打出一张黄色手牌' }, passes: 0, deadline: Date.now() + 9000 };
      const illegalTaskBlocked = canPlay(players[0].hand[0]) === false;   // 上家蓝5，任务黄6 → 黄6 不能出
      potato.task = { kind: 'color', color: 'blue', text: '打出一张蓝色手牌' };
      const legalTaskAllowed = canPlay(players[0].hand[1]) === true && canPlay(players[0].hand[0]) === false;
      // 任务由当前桌面派生，抽样 200 次都不该出现「任务牌不合法」
      potato = null;
      let taskConsistent = true;
      for (let i = 0; i < 200; i++) {
        const t = stackNewTask();
        let legal = false;
        for (const c of COLORS) {
          for (const type of ['num', 'skip', 'reverse', 'draw2', 'wild', 'wd4']) {
            const card = mk(-1, type === 'wild' || type === 'wd4' ? 'wild' : c, type, type === 'num' ? 5 : null);
            if (stackTaskMatch(t, card) && canPlay(card, players[0])) legal = true;
          }
        }
        if (!legal) { taskConsistent = false; break; }
      }

      // 6) 叠叠叠：+4 罚牌优先，山芋任务不能抹掉罚牌、也不能跳过摸牌
      g = setup().gen;
      gameMode = 'stack';
      discard = [mk(9500, 'wild', 'wd4')];
      currentColor = 'green'; drawStack = 4; stackType = 'wd4';
      current = 0; phase = 'human'; busy = false; gameOver = false;
      potato = { holder: 0, task: { kind: 'wild', text: '打出一张万能牌' }, passes: 0, deadline: Date.now() + 9000 };
      players[0].hand = [mk(9501, 'green', 'num', 5), mk(9502, 'wild', 'wild'), mk(9503, 'wild', 'wd4')];
      const penaltyPriority = canPlay(players[0].hand[0]) === false && canPlay(players[0].hand[1]) === false && canPlay(players[0].hand[2]) === true;
      const beforeEat = players[0].hand.length;
      $('drawPile').click();
      await new Promise(r => setTimeout(r, 700));
      const potatoKeptAfterPenalty = drawStack === 0 && potato && potato.holder === 0 && players[0].hand.length === beforeEat + 4;

      return { aiDrewPlayed, penaltyFull, lastDraw2, stackNoSkip, illegalTaskBlocked, legalTaskAllowed, taskConsistent, penaltyPriority, potatoKeptAfterPenalty, build: window.__BUILD__ };
    });

    console.log(out);
    console.log('pageerrors:', errors);
    assert.deepEqual(errors, []);
    assert.equal(out.aiDrewPlayed, true, 'AI 应只打刚摸到的牌');
    assert.equal(out.penaltyFull, true, '罚牌应跨洗牌抽满且不出现空牌');
    assert.equal(out.lastDraw2, true, '最后一张 +2 下家应吃罚牌并结算');
    assert.equal(out.stackNoSkip, true, '+2 叠加后不能跳过下家');
    assert.equal(out.illegalTaskBlocked, true, '山芋任务牌必须同时满足 UNO 跟牌规则');
    assert.equal(out.legalTaskAllowed, true, '合法任务牌应能正常打出');
    assert.equal(out.taskConsistent, true, '山芋任务必须从当前桌面派生，保证合法可出');
    assert.equal(out.penaltyPriority, true, '罚牌优先于山芋任务，不能拿任务牌抹掉 +4');
    assert.equal(out.potatoKeptAfterPenalty, true, '吃罚后山芋仍留在原持有者手里');
    await page.close();
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
