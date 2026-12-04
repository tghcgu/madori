import assert from 'node:assert/strict';

// 3Dを歩いて見る（一人称視点）: 入る・キーで歩く・壁で止まる・ドアは通れる・押した所へ歩く・見回す・画角と目の高さ・
// 2Dの印・階を移る・Esc で前の視点に戻る・目の高さと画角を覚える・ふだんのキーに漏れない
export async function verifyWalk({ open, output }) {
  const wall = (id, x1, y1, x2, y2) => ({ id, type: 'wall', x1, y1, x2, y2 });
  const room = (id, x, y, w, h) => ({ id, type: 'room', name: '', x, y, w, h, color: '#ffffff', surface: 'wood' });
  const data = {
    floors: [
      { id: 'f1', name: '1F', entities: [
        room('west', 0, 0, 300, 400), room('east', 300, 0, 300, 400),
        wall('top', 0, 0, 600, 0), wall('bottom', 0, 400, 600, 400), wall('left', 0, 0, 0, 400), wall('right', 600, 0, 600, 400),
        wall('middle', 300, 0, 300, 400),
        { id: 'door', type: 'door', x1: 300, y1: 160, x2: 300, y2: 240 },
        { id: 'chair', type: 'furniture', kind: 'chair', x: 470, y: 330, w: 45, h: 45, rotation: 0 },
      ] },
      { id: 'f2', name: '2F', entities: [
        room('upper', 0, 0, 300, 400),
        wall('u-top', 0, 0, 300, 0), wall('u-bottom', 0, 400, 300, 400), wall('u-left', 0, 0, 0, 400), wall('u-right', 300, 0, 300, 400),
      ] },
    ],
    activeFloor: 0, selectedId: null, roofs: [],
  };
  const page = await open(JSON.stringify(data));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const state = () => page.evaluate(() => window.__editorTest.walk());
  const place = (x, y, yaw, pitch = 0) => page.evaluate(([x, y, yaw, pitch]) => window.__editorTest.setWalk(x, y, yaw, pitch), [x, y, yaw, pitch]);
  const pose = () => page.evaluate(() => window.__editorTest.cameraPose());
  const frames = (count = 2) => page.evaluate(count => new Promise(resolve => {
    const step = left => (left ? requestAnimationFrame(() => step(left - 1)) : resolve());
    step(count);
  }), count);
  const hold = async (key, ms) => {
    await page.keyboard.down(key);
    await page.waitForTimeout(ms);
    await page.keyboard.up(key);
    await frames();
  };
  const near = (a, b, within, message) => assert.ok(Math.abs(a - b) <= within, `${message}: ${a} vs ${b}`);
  try {
    await page.locator('button[data-view-mode="split"]').first().click();
    await frames(3);
    assert.equal(await page.locator('#threeWalkToggle').isVisible(), true);
    assert.equal(await page.locator('#walkBar').isVisible(), false);
    assert.equal(await page.locator('#walkLayer').isVisible(), false);
    // 選んだ家具は、歩いている間の矢印キーで動かない
    const chairPoint = await page.evaluate(() => window.__editorTest.planPoint(492, 352));
    await page.mouse.click(chairPoint.x, chairPoint.y);
    assert.deepEqual(await page.evaluate(() => window.__editorTest.selection()), ['chair']);
    const orbit = await pose();

    // 入る: 部屋の真ん中に、目の高さ（立つ = 1.5m）で立つ。画角は歩く用（60度）
    await page.locator('#threeWalkToggle').click();
    await frames();
    let walk = await state();
    assert.ok(walk, 'walking starts');
    assert.ok([150, 450].includes(Math.round(walk.x)) && Math.round(walk.y) === 200, `starts in the middle of a room: ${walk.x}, ${walk.y}`);
    assert.equal(walk.floor, 0);
    near(walk.cameraY, walk.groundY + 1.5, 1e-6, 'eye height');
    assert.equal(walk.cameraFov, 60);
    assert.equal(await page.locator('#threeWalkToggle').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#walkBar').isVisible(), true);
    assert.equal(await page.locator('#walkMarkerBody').isVisible(), true, 'the 2D shows where you walk');
    assert.equal(await page.locator('#walkDownButton').isDisabled(), true, 'no floor below the ground floor');
    assert.equal(await page.locator('#walkUpButton').isDisabled(), false);

    // キーで歩く: 左を向いて W。左の壁の手前（体の半径 25cm）で止まる
    await place(150, 100, Math.PI / 2);
    await hold('KeyW', 1100);
    walk = await state();
    assert.ok(walk.x > 15 && walk.x < 45, `stops before the left wall: ${walk.x}`);
    near(walk.y, 100, 1, 'walking straight keeps the line');
    // 矢印キーは歩くのに使い、選んだ家具を動かさない
    await hold('ArrowDown', 300);
    walk = await state();
    assert.ok(walk.x > 45, `the down arrow walks back: ${walk.x}`);
    const chair = (await page.evaluate(() => window.__editorTest.snapshot())).floors[0].entities.find(item => item.id === 'chair');
    assert.deepEqual([chair.x, chair.y], [470, 330], 'arrow keys do not move the selected furniture while walking');

    // 真ん中の壁は通り抜けない（ドアのない所）
    await place(150, 60, -Math.PI / 2);
    await hold('KeyW', 1000);
    walk = await state();
    assert.ok(walk.x > 240 && walk.x < 290, `the middle wall stops you: ${walk.x}`);
    // 斜めに当たると、壁に沿ってすべる（左上へ進むと、左の壁に当たった所（y が 180 くらい）から、壁に沿って上へ）
    await place(150, 300, Math.PI / 4);
    await hold('KeyW', 1400);
    walk = await state();
    assert.ok(walk.x < 45 && walk.y < 150, `slides along the wall: ${walk.x}, ${walk.y}`);
    // ドアの所は通れる
    await place(150, 200, -Math.PI / 2);
    await hold('KeyW', 1200);
    walk = await state();
    assert.ok(walk.x > 330, `walks through the door: ${walk.x}`);

    // 押した所へ歩く: 少し下を向いて、前の床（2Dの (450, 120)）を押すと、そこまで歩いて止まる
    const arrived = () => page.waitForFunction(() => window.__editorTest.walk()?.goal === null, null, { timeout: 5000 });
    await place(450, 360, 0, -0.35);
    await frames();
    walk = await state();
    const spot = await page.evaluate(([y]) => window.__editorTest.project(450, 120, y), [walk.groundY]);
    await page.mouse.click(spot.x, spot.y);
    assert.ok((await state()).goal, 'pressing the floor sets where to walk');
    await arrived();
    walk = await state();
    assert.ok(Math.hypot(walk.x - 450, walk.y - 120) < 8, `walks to the pressed spot: ${walk.x}, ${walk.y}`);
    // 壁を押すと、壁の手前で止まる
    await place(450, 360, 0, -0.35);
    await frames();
    const wallSpot = await page.evaluate(([y]) => window.__editorTest.project(450, 0, y + 1.2), [walk.groundY]);
    await page.mouse.click(wallSpot.x, wallSpot.y);
    await arrived();
    walk = await state();
    assert.ok(walk.y > 15 && walk.y < 70, `stops before the pressed wall: ${walk.y}`);

    // ドラッグで見回す（右へドラッグすると左を向く）。ドラッグでは歩かない
    await place(450, 200, 0);
    walk = await state();
    const canvas = await page.locator('#threeCanvas').boundingBox();
    const center = { x: canvas.x + canvas.width / 2, y: canvas.y + canvas.height / 2 };
    await page.mouse.move(center.x, center.y);
    await page.mouse.down();
    await page.mouse.move(center.x + 120, center.y + 60, { steps: 8 });
    await page.mouse.up();
    await frames();
    const looked = await state();
    const perPixel = (60 * Math.PI) / 180 / canvas.height;
    near(looked.yaw - walk.yaw, 120 * perPixel, 0.02, 'dragging right turns left');
    assert.ok(looked.pitch > 0, 'dragging down looks up');
    near(looked.x, 450, 0.5, 'a drag does not walk');
    assert.equal(looked.goal, null);

    // ホイールで画角を広げる・つまみで変える。目の高さを変える
    await page.mouse.move(center.x, center.y);
    await page.mouse.wheel(0, 400);
    await frames();
    walk = await state();
    assert.ok(walk.fov > 70 && walk.cameraFov === walk.fov, `the wheel widens the view: ${walk.fov}`);
    await page.locator('#walkFovInput').fill('35');
    await frames();
    walk = await state();
    assert.equal(walk.fov, 35);
    assert.equal(walk.cameraFov, 35);
    await page.selectOption('#walkEyeSelect', '0.8');
    await frames();
    walk = await state();
    assert.equal(walk.eye, 0.8);
    near(walk.cameraY, walk.groundY + 0.8, 1e-6, 'the eye height changes');

    // 2Dの印をドラッグすると、そこへ移る
    await place(450, 200, 0);
    await frames();
    const body = await page.locator('#walkMarkerBody').boundingBox();
    const markerTo = await page.evaluate(() => window.__editorTest.planPoint(150, 300));
    near(body.x + body.width / 2, (await page.evaluate(() => window.__editorTest.planPoint(450, 200))).x, 2, 'the marker sits where you walk');
    await page.mouse.move(body.x + body.width / 2, body.y + body.height / 2);
    await page.mouse.down();
    await page.mouse.move(markerTo.x, markerTo.y, { steps: 6 });
    await page.mouse.up();
    await frames();
    walk = await state();
    assert.ok(Math.hypot(walk.x - 150, walk.y - 300) < 3, `dragging the 2D marker moves you: ${walk.x}, ${walk.y}`);
    // 向きのつまみを右へドラッグすると、右を向く
    const turn = await page.locator('#walkMarkerTurn').boundingBox();
    const right = await page.evaluate(() => window.__editorTest.planPoint(260, 300));
    await page.mouse.move(turn.x + turn.width / 2, turn.y + turn.height / 2);
    await page.mouse.down();
    await page.mouse.move(right.x, right.y, { steps: 6 });
    await page.mouse.up();
    walk = await state();
    near(Math.atan2(Math.sin(walk.yaw), Math.cos(walk.yaw)), -Math.PI / 2, 0.05, 'the turn handle sets the direction');

    // 上の階へ: 2階の部屋の中へ（いまの所が2階の外なら、いちばん近い部屋の真ん中）
    await place(450, 200, 0);
    await page.locator('#walkUpButton').click();
    await frames(3);
    walk = await state();
    assert.equal(walk.floor, 1);
    assert.ok(Math.hypot(walk.x - 150, walk.y - 200) < 2, `moves into a room on the upper floor: ${walk.x}, ${walk.y}`);
    near(walk.cameraY, walk.groundY + 0.8, 1e-6, 'stands on the upper floor');
    assert.ok(walk.groundY > 2.5);
    assert.equal(await page.locator('#walkUpButton').isDisabled(), true);
    assert.equal(await page.locator('#walkDownButton').isDisabled(), false);
    await page.screenshot({ path: `${output}/walk.png` });
    await page.locator('#walkDownButton').click();
    await frames(3);
    assert.equal((await state()).floor, 0);
    // 歩いている間も、2Dで物を選べる（階を移ると選択は外れる）
    await page.mouse.click(chairPoint.x, chairPoint.y);
    assert.deepEqual(await page.evaluate(() => window.__editorTest.selection()), ['chair']);
    assert.ok(await state(), 'clicking the 2D keeps walking');

    // Esc で歩くのをやめ、前の視点と画角に戻る
    await page.keyboard.press('Escape');
    await frames();
    assert.equal(await state(), null);
    const back = await pose();
    for (let index = 0; index < 3; index += 1) {
      near(back.position[index], orbit.position[index], 1e-6, 'the camera goes back');
      near(back.target[index], orbit.target[index], 1e-6, 'the target goes back');
    }
    assert.equal(await page.locator('#walkBar').isVisible(), false);
    assert.equal(await page.locator('#walkLayer').isVisible(), false);
    assert.equal(await page.locator('#threeWalkToggle').getAttribute('aria-pressed'), 'false');
    assert.deepEqual(await page.evaluate(() => window.__editorTest.selection()), ['chair'], 'Esc ends walking before clearing the selection');

    // 2Dだけにすると歩くのをやめる
    await page.locator('#threeWalkToggle').click();
    assert.ok(await state());
    await page.locator('button[data-view-mode="plan"]').first().click();
    await frames();
    assert.equal(await state(), null, 'switching to 2D only stops walking');
    await page.locator('button[data-view-mode="split"]').first().click();
    await frames();

    // 目の高さと画角は覚えておく（開き直しても歩いてはいない）
    await page.waitForTimeout(700);
    await page.reload();
    await page.waitForFunction(() => Boolean(window.__editorTest));
    assert.equal(await state(), null, 'walking does not resume after a reload');
    assert.equal(await page.locator('#walkEyeSelect').inputValue(), '0.8');
    assert.equal(await page.locator('#walkFovInput').inputValue(), '35');
    await page.locator('#threeWalkToggle').click();
    walk = await state();
    assert.equal(walk.eye, 0.8);
    assert.equal(walk.cameraFov, 35);
    await page.locator('#walkExitButton').click();
    assert.equal(await state(), null);
    assert.deepEqual(errors, []);
    console.log('PASS: walk through in first person (keys, walls, doors, click to walk, look, field of view, floors, 2D marker, exit)');
  } finally {
    await page.context().close();
  }
}
