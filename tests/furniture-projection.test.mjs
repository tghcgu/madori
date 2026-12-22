import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { buildFurnitureModel } from '../src/furniture-models.ts';
import { PART_MATERIALS } from '../src/furniture-shapes.ts';
import { drawFurnitureProjection } from '../src/furniture-projection.ts';

function record(key, build, tint) {
  const parts = [];
  let paths;
  const ctx = {
    globalAlpha: 0.8,
    fillStyle: '#eeeeee',
    beginPath() { paths = []; },
    moveTo(x, y) { paths.push([[x, y]]); },
    lineTo(x, y) { paths.at(-1).push([x, y]); },
    closePath() {},
    fill() { parts.push({ paths, alpha: this.globalAlpha, color: this.fillStyle }); },
    stroke() {},
  };
  drawFurnitureProjection(ctx, key, build, tint);
  assert.equal(ctx.globalAlpha, 0.8);
  assert.equal(ctx.fillStyle, '#eeeeee');
  return parts;
}

test('plan projection includes nested rotations, ignores invisible spacers and omits triangle seams', () => {
  const group = new THREE.Group();
  const upright = new THREE.Group();
  upright.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 2, 1).toNonIndexed()));
  const spacer = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3));
  spacer.material.visible = false;
  upright.add(spacer);
  group.add(upright);
  group.rotation.z = Math.PI / 2;
  const parts = record('box', () => group);
  assert.equal(parts.length, 1);
  assert.equal(parts[0].color, '#eeeeee');
  assert.equal(parts[0].paths.length, 1);
  const corners = parts[0].paths[0].map(point => point.map(Math.round));
  assert.equal(corners.length, 4);
  assert.deepEqual(corners.sort(), [[-100, -50], [-100, 50], [100, -50], [100, 50]]);
  assert.deepEqual(record('box', () => assert.fail('rebuilt unchanged model')), parts);
});

test('a tipped vending machine keeps the colors of its cans when the body is recolored', () => {
  const build = () => buildFurnitureModel({
    kind: 'vendingMachine', w: 100, h: 183, tilt: { direction: 'back', thickness: 75 },
  }, false);
  const colors = record('vending', build).map(part => part.color);
  const { red, goodsA, goodsB, goodsC, goodsD } = PART_MATERIALS;
  for (const paint of [red, goodsA, goodsB, goodsC, goodsD]) assert.ok(colors.includes(paint.color));
  const cached = () => assert.fail('color change should reuse the projection');
  const tinted = record('vending', cached, '#123456').map(part => part.color);
  assert.deepEqual(tinted, colors.map(color => color === red.color ? '#123456' : color));
  assert.deepEqual(record('vending', cached).map(part => part.color), colors);
});

test('plan projection draws lower parts first and keeps wheel holes open', () => {
  const group = new THREE.Group();
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(1, 0.2));
  wheel.rotation.x = Math.PI / 2;
  wheel.position.y = 2;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5 }));
  group.add(wheel, glass);
  const [below, above] = record('wheel', () => group);
  assert.equal(below.alpha, 0.4);
  assert.equal(above.alpha, 0.8);
  assert.equal(above.paths.length, 2);
  const winding = path => Math.sign(path.reduce((area, [x, y], i) => {
    const [u, v] = path[(i + 1) % path.length];
    return area + x * v - y * u;
  }, 0));
  assert.deepEqual(above.paths.map(winding).sort(), [-1, 1]);
});

test('the underside of a double-sided leaf is visible after tipping', () => {
  const group = new THREE.Group();
  const leaf = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  leaf.rotation.x = Math.PI / 2;
  group.add(leaf);
  const [part] = record('leaf', () => group);
  assert.equal(part.paths[0].length, 4);
});
