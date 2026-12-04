// 3Dを歩いて見る（一人称視点）の決まりと、向き・動く量の計算。three.js は読み込まない（テストが Node でそのまま読む）。
// 向き yaw は、真上から見て左回りが正（0 は2Dの上向き）。pitch は上を見るほど正。2Dの向きは、x が右・y が下
import { pointInPolygon, signedArea } from "./floor-outline.ts";
import type { Polygon } from "polygon-clipping";

export interface Vec2 { x: number; y: number }

// 目の高さ（床から m）。創作の背景によく使う高さを並べる
export const WALK_EYES: { value: number; label: string }[] = [
  { value: 0.8, label: "床に座る" },
  { value: 1.15, label: "いすに座る" },
  { value: 1.5, label: "立つ" },
  { value: 1.75, label: "背の高い人" },
  { value: 2.3, label: "天井の近く" },
];
export const DEFAULT_WALK_EYE = 1.5;

// 画角（縦、度）。ホイールと「画角」のつまみで変える
export const WALK_FOV_MIN = 20;
export const WALK_FOV_MAX = 100;
export const DEFAULT_WALK_FOV = 60;

// 歩く速さ（m/秒）。Shift で WALK_RUN 倍。クリックした所へは WALK_GOAL_SPEED で歩き、着く前に少しずつゆるめる
export const WALK_SPEED = 2;
export const WALK_RUN = 2.25;
export const WALK_GOAL_SPEED = 3;
// ←→で向きを変える速さ（ラジアン/秒）
export const WALK_TURN = Math.PI / 2;
// 体の半径（m）。壁にこれより近づかない。ドア（幅70cmほど）は通れる
export const WALK_RADIUS = 0.25;
// 見上げ・見下ろしの限り（真上・真下ちょうどは向きが決まらない）
export const WALK_PITCH_LIMIT = (85 * Math.PI) / 180;

export function isWalkEye(value: unknown): value is number {
  return WALK_EYES.some((eye) => eye.value === value);
}

export function clampWalkFov(value: number): number {
  return Number.isFinite(value) ? Math.min(WALK_FOV_MAX, Math.max(WALK_FOV_MIN, value)) : DEFAULT_WALK_FOV;
}

export function clampPitch(pitch: number): number {
  return Math.min(WALK_PITCH_LIMIT, Math.max(-WALK_PITCH_LIMIT, pitch));
}

// 前の向き（2Dの向き、長さ1）
export function walkForward(yaw: number): Vec2 {
  return { x: -Math.sin(yaw), y: -Math.cos(yaw) };
}

// 右の向き（2Dの向き、長さ1）
export function walkRight(yaw: number): Vec2 {
  return { x: Math.cos(yaw), y: -Math.sin(yaw) };
}

// 2Dの向き（x, y）を向いたときの yaw
export function yawOf(x: number, y: number): number {
  return Math.atan2(-x, -y);
}

// 押しているキー（前・後ろ・左・右）から、seconds 秒で動く量（m、2Dの向き）。斜めでも速さは同じ
export function walkStep(keys: { forward: boolean; back: boolean; left: boolean; right: boolean }, yaw: number, seconds: number, run = false): Vec2 {
  const ahead = Number(keys.forward) - Number(keys.back);
  const aside = Number(keys.right) - Number(keys.left);
  if (!ahead && !aside) return { x: 0, y: 0 };
  const length = (WALK_SPEED * (run ? WALK_RUN : 1) * seconds) / Math.hypot(ahead, aside);
  const forward = walkForward(yaw), right = walkRight(yaw);
  return { x: (forward.x * ahead + right.x * aside) * length, y: (forward.y * ahead + right.y * aside) * length };
}

// クリックした所へ歩くとき、seconds 秒で動く量（m）。distance は残りの道のり（m）。着く前にゆるめ、行き過ぎない
export function goalStep(distance: number, seconds: number): number {
  if (distance <= 0) return 0;
  const speed = Math.max(0.4, Math.min(WALK_GOAL_SPEED, distance * 4));
  return Math.min(distance, speed * seconds);
}

// 壁にぶつかったとき、壁に沿う向きだけを残す。normal は壁の面の向き（長さ1、体のいる側を向く）。壁から離れる向きなら、そのまま
export function slideAlongWall(move: Vec2, normal: Vec2): Vec2 {
  const into = move.x * normal.x + move.y * normal.y;
  if (into >= 0) return move;
  return { x: move.x - normal.x * into, y: move.y - normal.y * into };
}

// ドラッグで見回すとき、画面を dx, dy（px）動かしたぶん向きを変える量。つかんだ景色が指についてくる速さ（縦の画角を画面の高さで割る）。
// 右へドラッグすると景色が右へ動く（左を向く）、下へドラッグすると景色が下へ動く（上を向く）
export function lookTurn(dx: number, dy: number, fov: number, height: number): { yaw: number; pitch: number } {
  const perPixel = (fov * Math.PI) / 180 / Math.max(1, height);
  return { yaw: dx * perPixel, pitch: dy * perPixel };
}

// 縦の画角（度）と画面の縦横比から、横の画角（ラジアン）
export function horizontalFov(fov: number, aspect: number): number {
  return 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * Math.max(0.01, aspect));
}

// 床（多角形）の中にある、真ん中に近い点。外枠の真ん中が床の外（L字の部屋など）なら、中の点から真ん中にいちばん近い所
export function insidePoint(polygon: Polygon): Vec2 | null {
  const ring = polygon[0];
  if (!ring?.length) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of ring) {
    minX = Math.min(minX, x); minY = Math.min(minY, y);
    maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
  }
  const center = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
  if (pointInPolygon(center.x, center.y, polygon)) return center;
  let best: Vec2 | null = null, bestDistance = Infinity;
  const steps = 24;
  for (let i = 0; i <= steps; i += 1) {
    for (let j = 0; j <= steps; j += 1) {
      const x = minX + ((maxX - minX) * i) / steps, y = minY + ((maxY - minY) * j) / steps;
      if (!pointInPolygon(x, y, polygon)) continue;
      const d = Math.hypot(x - center.x, y - center.y);
      if (d < bestDistance) { best = { x, y }; bestDistance = d; }
    }
  }
  return best;
}

// 歩き始める所: 見ていた所（preferred）がある床の真ん中（重なっていれば、いちばん狭い床。庭の上の部屋なら部屋）。
// 床の外なら、いちばん近い床の真ん中。見ていた所がなければ、いちばん広い床の真ん中。床がなければ見ていた所
export function walkStartPoint(floors: Polygon[], preferred: Vec2 | null): Vec2 | null {
  const area = (polygon: Polygon) => Math.abs(signedArea(polygon[0]));
  if (preferred) {
    const under = floors.filter((polygon) => pointInPolygon(preferred.x, preferred.y, polygon)).sort((a, b) => area(a) - area(b));
    for (const polygon of under) {
      const point = insidePoint(polygon);
      if (point) return point;
    }
  }
  let best: Vec2 | null = null, bestScore = Infinity;
  for (const polygon of floors) {
    const point = insidePoint(polygon);
    if (!point) continue;
    const score = preferred ? Math.hypot(point.x - preferred.x, point.y - preferred.y) : -area(polygon);
    if (score < bestScore) { best = point; bestScore = score; }
  }
  return best ?? preferred;
}

// 向き yaw のまわりで、壁までいちばん遠くまで見渡せる向き。free(yaw) はその向きの壁までの距離（m）。
// yaw の向きに enough m あればそのまま。なければ16の向きから選ぶ（同じくらいなら yaw に近い向き）
export function openYaw(yaw: number, free: (yaw: number) => number, enough = 1.5): number {
  if (free(yaw) >= enough) return yaw;
  let best = yaw, bestScore = -Infinity;
  for (let index = 0; index < 16; index += 1) {
    const candidate = yaw + (index * Math.PI) / 8;
    const turn = Math.abs(Math.atan2(Math.sin(candidate - yaw), Math.cos(candidate - yaw)));
    const score = Math.min(free(candidate), 6) - turn * 0.3;
    if (score > bestScore) { best = candidate; bestScore = score; }
  }
  return best;
}
