import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const key = 'madori-quick-3d-plan';
// タブ間の書き込み順を待っている間は、前の保存内容を読まない。
export async function readSavedPlan(page) {
  await page.waitForFunction(() => !window.__editorTest.saving());
  return page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
}
const waitForSave = page => page.locator('#saveStatus').filter({ hasText: '保存済み' }).waitFor({ state: 'visible' });
const snapshot = page => page.evaluate(() => window.__editorTest.snapshot());
const file = text => ({ name: 'test.json', mimeType: 'application/json', buffer: Buffer.from(text) });
const addFloor = page => page.locator('#floorTabs button[title="上の階を追加"]').click();

export async function verifySaveSafety({ open, plan }) {
  // 先に開いていた別タブで階を切り替えたり編集したりしても、新しい間取りを上書きしない。
  const chair = { id: 'chair', type: 'furniture', kind: 'chair', x: 100, y: 100, w: 45, h: 45, rotation: 0 };
  const start = plan([chair]);
  start.selectedId = chair.id;
  start.floors.push({ id: 'f2', name: '2F', entities: [] });
  const page = await open(JSON.stringify(start));
  try {
    const other = await page.context().newPage();
    await other.goto(page.url(), { waitUntil: 'domcontentloaded' });
    await other.waitForFunction(() => Boolean(window.__editorTest));
    assert.equal(await other.locator('#furnitureWInput').inputValue(), '45');
    await page.locator('#furnitureWInput').fill('111');
    await page.locator('#furnitureWInput').press('Tab');
    await waitForSave(page);
    const updated = await readSavedPlan(page);
    assert.equal(updated.floors[0].entities[0].w, 111);
    await other.locator('#saveConflictMessage').waitFor({ state: 'visible' });
    await other.locator('#saveFailCloseButton').click();
    await other.locator('#floorTabs .floor-tab-list button').nth(1).click();
    assert.equal((await snapshot(other)).activeFloor, 1);
    assert.deepEqual(await readSavedPlan(other), updated, 'switching floors in a stale tab preserves the latest edit');
    await addFloor(other);
    assert.equal((await snapshot(other)).floors.length, 3, 'the unsaved edit remains in the second tab');
    await other.locator('#saveFailNotice #saveConflictMessage').filter({ hasText: '別のタブ' }).waitFor({ state: 'visible' });
    assert.deepEqual(await readSavedPlan(other), updated, 'editing the stale tab cannot overwrite the latest save');
    assert.equal(await page.locator('#saveFailNotice').isVisible(), false);
    const [download] = await Promise.all([other.waitForEvent('download'), other.locator('#saveFailExportButton').click()]);
    const exported = JSON.parse(await readFile(await download.path(), 'utf8'));
    assert.equal(exported.floors.length, 3, 'the conflict notice exports the unsaved plan');
    assert.equal(exported.floors[0].entities[0].w, 45);
    // 書き出し後に最新の保存内容を開くと、新しい状態をもとに編集・保存できる。
    other.once('dialog', dialog => dialog.accept());
    await other.locator('#saveConflictReloadButton').click();
    await other.waitForFunction(() => window.__editorTest?.snapshot().floors[0].entities[0]?.w === 111);
    assert.equal((await snapshot(other)).floors.length, 2);
    assert.equal(await other.locator('#saveFailNotice').isVisible(), false);
    await addFloor(other);
    await waitForSave(other);
    const resumed = await readSavedPlan(other);
    assert.equal(resumed.floors.length, 3);
    assert.equal(resumed.floors[0].entities[0].w, 111);
    await other.keyboard.press('[');
    await other.reload({ waitUntil: 'domcontentloaded' });
    await other.waitForFunction(() => Boolean(window.__editorTest));
    assert.equal((await snapshot(other)).activeFloor, 1, 'the tab remembers its floor after reload');
    assert.deepEqual(await readSavedPlan(other), resumed, 'viewing another floor does not rewrite the plan');
  } finally {
    await page.context().close();
  }

  // 最初のタブが保存用ロックを取ってから書き込むまでの間に、もう一方でも編集する。
  const first = await open(JSON.stringify(start));
  try {
    const second = await first.context().newPage();
    await second.goto(first.url(), { waitUntil: 'domcontentloaded' });
    await second.waitForFunction(() => Boolean(window.__editorTest));
    await first.evaluate(key => {
      const request = navigator.locks.request.bind(navigator.locks);
      navigator.locks.request = (name, options, save) => {
        if (name !== key) return request(name, options, save);
        return request(name, options, async lock => {
          await new Promise(resolve => { window.__continueSave = resolve; });
          return save(lock);
        });
      };
    }, key);
    await first.locator('#furnitureWInput').fill('112');
    await first.locator('#furnitureWInput').press('Tab');
    await first.waitForFunction(() => Boolean(window.__continueSave));
    // 保存待ちにページを閉じても、ロックと競合確認を省略して書き込まない。
    assert.ok(await first.evaluate(() => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      window.dispatchEvent(new PageTransitionEvent('pagehide'));
      return event.defaultPrevented && window.__editorTest.saving();
    }));
    await second.locator('#furnitureHInput').fill('77');
    await second.locator('#furnitureHInput').press('Tab');
    await second.locator('#saveConflictMessage').waitFor({ state: 'visible' });
    assert.deepEqual(await readSavedPlan(second), start, 'the competing tab does not write while the first holds the lock');
    await first.evaluate(() => window.__continueSave());
    const winner = (await readSavedPlan(first)).floors[0].entities[0];
    assert.deepEqual([winner.w, winner.h], [112, 45]);
    assert.equal((await snapshot(second)).floors[0].entities[0].h, 77, 'the other edit stays available for export');
  } finally {
    await first.context().close();
  }

  // 「組み合わせました」の通知が消えるとき、失敗した自動保存を「保存済み」に戻さない。
  const combine = await open(JSON.stringify(plan()));
  try {
    const before = await readSavedPlan(combine);
    await combine.evaluate(key => {
      const original = Storage.prototype.setItem;
      window.__restoreStorage = () => { Storage.prototype.setItem = original; };
      Storage.prototype.setItem = function (name, value) {
        if (name === key) throw new DOMException('Full', 'QuotaExceededError');
        return original.call(this, name, value);
      };
    }, key);
    await combine.locator('#combineInput').setInputFiles(file(JSON.stringify(plan([chair]))));
    await combine.locator('#saveFailNotice').waitFor({ state: 'visible' });
    assert.equal((await snapshot(combine)).floors[0].entities.length, 2);
    await combine.locator('#saveFailCloseButton').click();
    await combine.locator('#operationStatus').waitFor({ state: 'hidden' });
    assert.match(await combine.locator('#saveStatus').textContent(), /自動保存失敗/);
    assert.deepEqual(await readSavedPlan(combine), before);
    await combine.evaluate(() => window.__restoreStorage());
    await addFloor(combine);
    await waitForSave(combine);
    const recovered = await readSavedPlan(combine);
    assert.equal(recovered.floors.length, 2);
    assert.equal(recovered.floors[0].entities.length, 2, 'the next successful save includes the combined furniture');
  } finally {
    await combine.context().close();
  }

  // スマホ幅ではロゴの下の状態欄が隠れる。読み込みのエラーは画面内に知らせる。
  const viewport = { width: 375, height: 740 };
  const mobile = await open(JSON.stringify(plan()), { viewport, isMobile: true, hasTouch: true });
  try {
    const before = await readSavedPlan(mobile);
    await mobile.locator('#importInput').setInputFiles(file('{ broken'));
    const message = mobile.locator('#operationStatus').filter({ hasText: '読み込み失敗' });
    await message.waitFor({ state: 'visible' });
    const box = await message.boundingBox();
    const topbar = await mobile.locator('.topbar').boundingBox();
    assert.ok(box && box.x >= 0 && box.y >= topbar.y + topbar.height && box.x + box.width <= viewport.width && box.y + box.height <= viewport.height,
      'the import error fits inside the phone viewport below the top bar');
    assert.deepEqual(await readSavedPlan(mobile), before);
  } finally {
    await mobile.context().close();
  }
  console.log('PASS: stale tabs do not overwrite newer edits, failed saves stay visible until recovery, and mobile import errors appear on screen');
}
