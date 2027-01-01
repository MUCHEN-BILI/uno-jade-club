/* 用项目录屏工具同一份 playwright-core 运行 node tools/check-render.cjs。
   在临时浏览器中固定牌序，检查对手换手时的 DOM 变化。 */
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

async function main() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    for (const [quality, forceHQ] of [[0, false], [2, false], [2, true]]) {
      const page = await browser.newPage({
        viewport: { width: 796, height: 360 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true
      });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.context().setOffline(true);
      await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href);
      await page.evaluate(({ quality, forceHQ }) => {
        let seed = 4171;
        Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        Object.assign(SAVE, { quality, forceHQ, tutGameDone: true, aiRandomSkin: false });
        applyPerf();
        document.querySelectorAll('.overlay.show').forEach(el => el.classList.remove('show'));
        // 只测渲染，跳过发牌、音乐和回合定时器。
        dealOpening = () => {};
        BGM.start = () => {};
        gameMode = 'classic';
        startGame();
        current = 1;
        phase = 'ai';
        busy = false;
        render();
      }, { quality, forceHQ });
      await page.waitForTimeout(800);
      const result = await page.evaluate(async () => {
        const hand = $('hand');
        const nodes = [...hand.children];
        const result = { handChanges: 0, miniChanges: 0, pileChanges: 0 };
        const observer = new MutationObserver(records => {
          for (const r of records) {
            if (r.target === hand || hand.contains(r.target)) result.handChanges++;
            else if (r.target.id === 'discardSlot') result.pileChanges += r.addedNodes.length + r.removedNodes.length;
            else result.miniChanges++;
          }
        });
        observer.observe(hand, { childList: true, attributes: true, subtree: true });
        for (const el of document.querySelectorAll('.mini-hand,#discardSlot')) observer.observe(el, { childList: true });
        for (let i = 0; i < 60; i++) {
          if (i % 2 === 0) {
            current = 1 + (i / 2) % 3;
            const other = players[current].hand;
            const card = other.pop();
            other.push(deck.pop());
            discard.push(card);
            currentColor = card.color;
          }
          render();
          await new Promise(resolve => requestAnimationFrame(resolve));
          if (!$('opp' + current).classList.contains('active')) throw Error('对手高亮未更新');
          if ($('discardSlot').querySelector('.card:last-child').dataset.t !== discard.at(-1).type) throw Error('顶牌错误');
        }
        observer.disconnect();
        result.stable = nodes.length === 7 && nodes.every((el, i) => hand.children[i] === el);
        players[0].hand.splice(2, 1);
        render();
        result.removed = hand.childElementCount === 6 && hand.children[2] === nodes[3] && !nodes[2].isConnected;
        return result;
      });
      console.log({ quality, forceHQ, ...result });
      assert.deepEqual(errors, []);
      // 新增 30 张，移走 28 张，另外两张填满弃牌堆。
      assert.deepEqual(result, { handChanges: 0, miniChanges: 0, pileChanges: 58, stable: true, removed: true });
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
