import assert from 'node:assert/strict';

// 幅・奥行・高さが異なる棚で、倒す向きと平面上の回転を別々に変える。
export async function verifyFurnitureTilt({ open, plan, output }) {
  const data = plan();
  data.floors[0].entities.push({ id: 'shelf', type: 'furniture', kind: 'shelf', x: 250, y: 182, w: 100, h: 36, rotation: 0 });
  const page = await open(JSON.stringify(data), { hasTouch: true });
  try {
    const tilt = direction => page.locator(`[data-furniture-tilt="${direction}"]`);
    const turn = degrees => page.locator(`[data-furniture-turn="${degrees}"]`);
    const shelf = () => page.evaluate(() => window.__editorTest.snapshot().floors[0].entities.find(item => item.id === 'shelf'));
    const hit = (x, y) => page.evaluate(([x, y]) => window.__editorTest.hit(x, y), [x, y]);
    const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.1, `${actual} cm ≈ ${expected} cm`);
    async function check(direction, w, h, height, rotation = 0) {
      const item = await shelf();
      assert.equal(await tilt(direction).getAttribute('aria-pressed'), 'true');
      if (direction === 'upright') assert.equal(item.tilt, undefined);
      else {
        assert.equal(item.tilt.direction, direction);
        near(item.tilt.thickness, height);
      }
      near(item.x + item.w / 2, 300);
      near(item.y + item.h / 2, 200);
      near(item.w, w);
      near(item.h, h);
      assert.equal(item.rotation, rotation);
      const { min, max } = await page.evaluate(() => window.__editorTest.bounds('shelf'));
      near(min[1] * 100, 8);
      near((max[1] - min[1]) * 100, height);
      near((max[0] - min[0]) * 100, rotation === 90 ? h : w);
      near((max[2] - min[2]) * 100, rotation === 90 ? w : h);
    }

    await page.locator('button[data-view-mode="split"]').click();
    const center = await page.evaluate(() => window.__editorTest.planPoint(300, 200));
    await page.mouse.click(center.x, center.y);
    await check('upright', 100, 36, 180);
    assert.equal(await hit(370, 200), 'room');
    await tilt('left').click();
    await check('left', 180, 36, 100);
    assert.equal(await hit(370, 200), 'shelf');
    await page.locator('#undoButton').click();
    await check('upright', 100, 36, 180);
    await page.locator('#redoButton').click();
    await check('left', 180, 36, 100);
    await tilt('right').click();
    await check('right', 180, 36, 100);

    // 前に倒すと背板が上。後ろに倒すと、本のない所は背板までくぼんで見える。
    const top = () => page.evaluate(() => window.__editorTest.topAt('shelf', 311, 177));
    const symbol = async () => page.evaluate(item => window.__editorTest.symbolImage(item), await shelf());
    await tilt('front').click();
    await check('front', 100, 180, 36);
    near((await top()) * 100, 44);
    const faceDown = await symbol();
    await tilt('back').click();
    await check('back', 100, 180, 36);
    const recess = await top();
    assert.ok(recess > 0.08 && recess < 0.2, 'the shelf recess faces up in 3D');
    assert.ok(await symbol() !== faceDown, 'the plan distinguishes the open front from the back');
    await page.screenshot({ path: `${output}/furniture-tilt.png` });

    await page.keyboard.press('r');
    await page.keyboard.press('f');
    await check('back', 100, 180, 36, 90);
    assert.equal((await shelf()).flip, true);
    assert.equal(await hit(370, 200), 'shelf');
    await page.reload();
    await check('back', 100, 180, 36, 90);
    assert.equal((await shelf()).flip, true);
    await page.locator('#entityLockedInput').check();
    assert.ok(await tilt('upright').isDisabled());
    assert.ok(await turn(-90).isDisabled());
    await page.locator('#entityLockedInput').uncheck();
    await turn(-90).click();
    await check('back', 100, 180, 36);
    await turn(90).click();
    await tilt('upright').click();
    await check('upright', 100, 36, 180, 90);
    assert.equal((await shelf()).flip, true);

    // 左右反転中は「左」で、反転前の右に倒れる。間取り専用版でも同じ姿勢から編集できる。
    await turn(-90).click();
    await tilt('left').click();
    assert.equal((await shelf()).tilt.direction, 'right');
    assert.equal(await tilt('left').getAttribute('aria-pressed'), 'true');
    await page.locator('#furnitureWInput').fill('210');
    await page.locator('#furnitureWInput').press('Tab');
    await page.evaluate(() => localStorage.setItem('madori-quick-3d-selection-on-plan', 'on'));
    await page.setViewportSize({ width: 375, height: 740 });
    await page.goto(new URL('/plan/', page.url()).href);
    await page.locator('#planSelectionBar strong').tap();
    assert.equal(await tilt('left').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#furnitureWInput').inputValue(), '210');
    await tilt('back').tap();
    await page.screenshot({ path: `${output}/furniture-tilt-phone.png` });
    const lying = await shelf();
    assert.equal(lying.h, 210);
    const [nw, se] = await page.evaluate(({ x, y, w, h }) => [
      window.__editorTest.planPoint(x, y), window.__editorTest.planPoint(x + w, y + h),
    ], lying);
    assert.ok(nw.x > 0 && se.x < 375 && nw.y > (await page.locator('#planCanvas').boundingBox()).y);
    assert.ok(se.y < (await page.locator('#planSelection').boundingBox()).y, 'the phone sheet leaves the tipped shelf visible');
    await tilt('upright').tap();
    assert.equal((await shelf()).bodyHeight, 210);
    await tilt('left').tap();
    await page.locator('#furnitureKindInput').selectOption('stairs');
    assert.equal((await shelf()).tilt, undefined);
    assert.equal((await shelf()).bodyHeight, undefined);
    assert.equal(await tilt('left').count(), 0);
  } finally {
    await page.context().close();
  }
  console.log('PASS: tipped furniture in plan and 3D, floor contact, picking, undo, reload, lock, rotation and flip');
}
