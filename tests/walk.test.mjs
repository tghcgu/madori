import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_WALK_EYE, DEFAULT_WALK_FOV, WALK_EYES, WALK_FOV_MAX, WALK_FOV_MIN, WALK_PITCH_LIMIT, WALK_RUN, WALK_SPEED,
  clampPitch, clampWalkFov, goalStep, horizontalFov, insidePoint, isWalkEye, lookTurn, openYaw, slideAlongWall,
  walkForward, walkRight, walkStartPoint, walkStep, yawOf,
} from '../src/walk.ts';

const close = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-9, message ?? `${a} != ${b}`);
const rect = (x, y, w, h) => [[[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]];

test('eye heights and the field of view are validated', () => {
  assert.equal(isWalkEye(DEFAULT_WALK_EYE), true);
  for (const eye of WALK_EYES) assert.equal(isWalkEye(eye.value), true);
  for (const value of [1.49, 0, -1, '1.5', null, undefined, NaN]) assert.equal(isWalkEye(value), false);
  // 低い順に並び、ラベルが重ならない
  assert.deepEqual(WALK_EYES.map((eye) => eye.value), [...WALK_EYES.map((eye) => eye.value)].sort((a, b) => a - b));
  assert.equal(new Set(WALK_EYES.map((eye) => eye.label)).size, WALK_EYES.length);
  assert.equal(clampWalkFov(10), WALK_FOV_MIN);
  assert.equal(clampWalkFov(500), WALK_FOV_MAX);
  assert.equal(clampWalkFov(45), 45);
  assert.equal(clampWalkFov(NaN), DEFAULT_WALK_FOV);
  assert.equal(clampWalkFov(Infinity), DEFAULT_WALK_FOV);
  assert.equal(clampPitch(10), WALK_PITCH_LIMIT);
  assert.equal(clampPitch(-10), -WALK_PITCH_LIMIT);
  assert.equal(clampPitch(0.3), 0.3);
});

test('yaw 0 faces up in 2D and turns counterclockwise seen from above', () => {
  const up = walkForward(0);
  close(up.x, 0); close(up.y, -1);
  // 左回りに90度: 2Dの左を向く。右はいつも前の右
  const left = walkForward(Math.PI / 2);
  close(left.x, -1); close(left.y, 0);
  const right = walkRight(0);
  close(right.x, 1); close(right.y, 0);
  for (const yaw of [0, 0.7, 2, -2.5]) {
    const forward = walkForward(yaw);
    close(yawOf(forward.x, forward.y), Math.atan2(Math.sin(yaw), Math.cos(yaw)));
    // 右は前を時計回りに90度（2Dの y は下向き）
    const side = walkRight(yaw);
    close(side.x, -forward.y); close(side.y, forward.x);
  }
});

test('walking keys move at the same speed straight and diagonally', () => {
  const none = walkStep({ forward: false, back: false, left: false, right: false }, 0, 1);
  assert.deepEqual(none, { x: 0, y: 0 });
  const forward = walkStep({ forward: true, back: false, left: false, right: false }, 0, 0.5);
  close(forward.x, 0); close(forward.y, -WALK_SPEED * 0.5);
  const diagonal = walkStep({ forward: true, back: false, left: false, right: true }, 0, 0.5);
  close(Math.hypot(diagonal.x, diagonal.y), WALK_SPEED * 0.5);
  assert.ok(diagonal.x > 0 && diagonal.y < 0);
  // 前と後ろを同時に押すと動かない。Shift で速く
  assert.deepEqual(walkStep({ forward: true, back: true, left: false, right: false }, 1, 1), { x: 0, y: 0 });
  const run = walkStep({ forward: false, back: true, left: false, right: false }, 0, 1, true);
  close(run.y, WALK_SPEED * WALK_RUN);
});

test('walking to a pressed spot slows down and never overshoots', () => {
  assert.equal(goalStep(0, 1), 0);
  assert.equal(goalStep(-1, 1), 0);
  assert.equal(goalStep(0.05, 1), 0.05);
  // 遠いと速く、近いとゆっくり（それでも少しずつは進む）
  assert.ok(goalStep(10, 0.1) > goalStep(0.3, 0.1));
  assert.ok(goalStep(0.01, 0.016) > 0);
  assert.ok(goalStep(10, 0.1) <= 0.3 + 1e-9);
});

test('hitting a wall keeps only the part along the wall', () => {
  // 上の壁（体の側の下を向く面）へ斜めに進むと、横にすべる
  const slide = slideAlongWall({ x: 1, y: -1 }, { x: 0, y: 1 });
  close(slide.x, 1); close(slide.y, 0);
  // 壁から離れる向きは、そのまま
  assert.deepEqual(slideAlongWall({ x: 1, y: 1 }, { x: 0, y: 1 }), { x: 1, y: 1 });
  // まっすぐ当たると止まる
  const stop = slideAlongWall({ x: 0, y: -2 }, { x: 0, y: 1 });
  close(stop.x, 0); close(stop.y, 0);
});

test('dragging turns as far as the view moves on screen', () => {
  const turn = lookTurn(100, -50, 60, 600);
  close(turn.yaw, (100 * Math.PI) / 3 / 600);
  close(turn.pitch, (-50 * Math.PI) / 3 / 600);
  assert.ok(Number.isFinite(lookTurn(10, 10, 60, 0).yaw));
  close(horizontalFov(60, 1), Math.PI / 3);
  assert.ok(horizontalFov(60, 2) > Math.PI / 3);
  assert.ok(Number.isFinite(horizontalFov(60, 0)));
});

test('the inside point of a floor is its middle, or the nearest inside point for L shapes', () => {
  assert.deepEqual(insidePoint(rect(0, 0, 400, 200)), { x: 200, y: 100 });
  // L字: 外枠の真ん中（200,200）は床の外
  const ell = [[[0, 0], [400, 0], [400, 100], [100, 100], [100, 400], [0, 400], [0, 0]]];
  const point = insidePoint(ell);
  assert.ok(point);
  assert.ok((point.x <= 100 && point.y <= 400) || (point.y <= 100 && point.x <= 400));
  assert.equal(insidePoint([[]]), null);
  assert.equal(insidePoint([]), null);
});

test('walking starts in the middle of the room you were looking at', () => {
  const garden = rect(-500, -500, 2000, 2000);
  const living = rect(0, 0, 400, 300);
  const bedroom = rect(400, 0, 300, 300);
  // 見ていた所が部屋の中なら、その部屋の真ん中（庭と重なっていても、狭い部屋を選ぶ）
  assert.deepEqual(walkStartPoint([garden, living, bedroom], { x: 50, y: 20 }), { x: 200, y: 150 });
  assert.deepEqual(walkStartPoint([garden, living, bedroom], { x: 690, y: 290 }), { x: 550, y: 150 });
  // 部屋の外なら、いちばん近い部屋の真ん中
  assert.deepEqual(walkStartPoint([living, bedroom], { x: 900, y: 100 }), { x: 550, y: 150 });
  // 見ていた所がなければ、いちばん広い部屋。部屋がなければ見ていた所
  assert.deepEqual(walkStartPoint([living, bedroom], null), { x: 200, y: 150 });
  assert.deepEqual(walkStartPoint([], { x: 5, y: 6 }), { x: 5, y: 6 });
  assert.equal(walkStartPoint([], null), null);
});

test('the start direction turns away from a wall right in front', () => {
  // 前（yaw 0）が開けていれば、そのまま
  assert.equal(openYaw(0, () => 3), 0);
  // 前が壁で、左（yaw +90度）だけ開けている
  const free = (yaw) => {
    const angle = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    return Math.abs(angle - Math.PI / 2) < 0.2 ? 5 : 0.3;
  };
  const chosen = openYaw(0, free);
  close(Math.atan2(Math.sin(chosen), Math.cos(chosen)), Math.PI / 2);
  // どこも同じなら、いまの向き
  assert.equal(openYaw(1, () => 0.5), 1);
});
