import { DoubleSide, Mesh, Vector3, type BufferGeometry, type Group, type MeshStandardMaterial } from "three";
import type { Point2 } from "./furniture-shapes.ts";

// 倒した家具は、部品ごとに3Dの形を真上から見た輪郭にして、低い順に重ねる。
// 輪郭と部品の標準色を残し、利用者の色・線幅・絵柄は描くときに反映する。
interface Projection {
  top: number;
  bottom: number;
  opacity: number;
  color?: string;
  tintable: boolean;
  loops: Point2[][];
}

// 3Dの座標を0.01mm刻みの整数にして、面の継ぎ目にある丸め誤差を取り除く。
const quantize = (metres: number) => Math.round(metres * 1e5);

function projectPart(mesh: Mesh<BufferGeometry, MeshStandardMaterial>): Projection {
  const { index, attributes: { position } } = mesh.geometry;
  const points: Point2[] = [], ids: number[] = [];
  const vertices = new Map<string, number>();
  const p = new Vector3();
  let top = -Infinity, bottom = Infinity;
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
    top = Math.max(top, p.y);
    bottom = Math.min(bottom, p.y);
    // 同じ位置でも面ごとに頂点が分かれているので、ひとつにする
    const key = `${quantize(p.x)},${quantize(p.z)}`;
    let id = vertices.get(key);
    if (id === undefined) {
      id = points.length;
      points.push([p.x * 100, p.z * 100]);
      vertices.set(key, id);
    }
    ids.push(id);
  }

  // 上を向いた三角形の辺をたどる。隣の三角形と共有する辺は向きが逆なので打ち消し合い、
  // 対角線を描かずに外周と穴（自転車の車輪など）が残る。
  const next = points.map((): number[] => []);
  function edge(a: number, b: number): void {
    const reverse = next[b].indexOf(a);
    if (reverse < 0) next[a].push(b);
    else next[b].splice(reverse, 1);
  }
  const vertex = (i: number) => ids[index ? index.getX(i) : i];
  for (let i = 0; i < (index?.count ?? position.count); i += 3) {
    const a = vertex(i);
    let b = vertex(i + 1), c = vertex(i + 2);
    const [x, y] = points[a], [bx, by] = points[b], [cx, cy] = points[c];
    const cross = (bx - x) * (cy - y) - (by - y) * (cx - x);
    // 葉や布のような両面の部品は、裏を向いた面も同じ向きにそろえる。
    if (cross > 1e-8 && mesh.material.side === DoubleSide) [b, c] = [c, b];
    else if (cross >= -1e-8) continue;
    edge(a, b);
    edge(b, c);
    edge(c, a);
  }
  const loops: Point2[][] = [];
  for (let start = 0; start < next.length; start++) {
    while (next[start].length) {
      const loop = [points[start]];
      for (let i = next[start].pop()!; i !== start; i = next[i].pop()!) loop.push(points[i]);
      if (loop.length >= 3) loops.push(loop);
    }
  }
  // 部品で組む家具は起こしたときと同じ配色にする。ほかの家具は2Dの記号の塗り色を使う。
  const { material } = mesh;
  const color = material.name.startsWith("part-") ? `#${material.color.getHexString()}` : undefined;
  return {
    top: quantize(top), bottom: quantize(bottom), opacity: material.opacity,
    color, tintable: material.userData.tintable === true, loops,
  };
}

function project(group: Group): Projection[] {
  const parts: Projection[] = [];
  group.updateMatrixWorld(true);
  group.traverseVisible((object) => {
    if (object instanceof Mesh && object.material.visible) parts.push(projectPart(object));
  });
  // 同じ高さで面が重なる場合は、表面の薄い板（棚の背板など）を手前にする。
  return parts.sort((a, b) => a.top - b.top || a.bottom - b.bottom);
}

const cache = new Map<string, Projection[]>();

// 立体は部品がまとめられる前のものを受け取る。拡大・移動や色の変更では投影し直さない。
export function drawFurnitureProjection(ctx: CanvasRenderingContext2D, key: string, build: () => Group, tint?: string): void {
  let parts = cache.get(key);
  if (!parts) {
    parts = project(build());
    if (cache.size >= 128) cache.delete(cache.keys().next().value!);
    cache.set(key, parts);
  }

  const alpha = ctx.globalAlpha, fill = ctx.fillStyle;
  for (const { loops, opacity, color, tintable } of parts) {
    ctx.fillStyle = color && tintable && tint ? tint : color ?? fill;
    ctx.globalAlpha = alpha * Math.max(0.3, opacity);
    ctx.beginPath();
    for (const loop of loops) {
      ctx.moveTo(...loop[0]);
      for (let i = 1; i < loop.length; i++) ctx.lineTo(...loop[i]);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = fill;
  ctx.globalAlpha = alpha;
}
