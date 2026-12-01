import test from 'node:test';
import assert from 'node:assert/strict';
import { nodes, connections, locations } from '../src/data/campus.js';
import { findRoute } from '../src/utils/routes.js';

test('south path includes the crossing and branches and the confirmed north-south connection', () => {
  const route = findRoute(nodes, connections, 'mall-path', 'business-path');
  assert.ok(route);
  assert.ok(route.path.includes('crossing-west'));
  assert.ok(route.path.includes('crossing-east'));
  const joined = findRoute(nodes, connections, 'student-entry', 'business-path');
  assert.ok(joined);
  assert.ok(joined.path.includes('map-edge') && joined.path.includes('south-start'));
});

test('all route coordinates and connections refer to mapped nodes', () => {
  const ids = new Set(nodes.map(node => node.id));
  assert.equal(ids.size, nodes.length);
  for (const node of nodes) assert.ok(node.x >= 0 && node.x <= 100 && node.y >= 0 && node.y <= 100);
  for (const edge of connections) assert.ok(ids.has(edge.from) && ids.has(edge.to) && edge.distance > 0);
  assert.equal(locations.filter(node => node.id === 'multimedia-path').length, 1);
});


test('hostel and mall paths use the user-confirmed crossings', () => {
  const hospitalToHostel = findRoute(nodes, connections, 'hospital-path', 'gh1-path');
  assert.ok(hospitalToHostel.path.includes('south-west-bend-1'));
  const hostelToHostel = findRoute(nodes, connections, 'gh2-path', 'gh3-path');
  assert.deepEqual(hostelToHostel.path, ['gh2-path', 'gh3-path']);
  const hostelToMall = findRoute(nodes, connections, 'gh2-path', 'mall-path');
  assert.ok(hostelToMall.path.includes('gh2-south-middle'));
  assert.ok(hostelToMall.path.includes('mall-midpoint'));
});

test('southern blocks remain reference landmarks and only confirmed paths are routable', async () => {
  const { landmarks, mapWidth, mapHeight } = await import('../src/data/campus.js');
  assert.equal(mapWidth, 1886);
  assert.equal(mapHeight, 3610);
  for (let number = 25; number <= 38; number++) {
    const id = `block-${number}`;
    const block = landmarks.find(item => item.id === id);
    assert.ok(block, `missing ${id}`);
    assert.ok(block.x >= 0 && block.x <= 100 && block.y >= 0 && block.y <= 100);
    assert.equal(nodes.some(node => node.id === id), false);
    assert.equal(findRoute(nodes, connections, 'student-entry', id), null);
  }
  const entry = nodes.find(node => node.id === 'student-entry');
  assert.ok(Math.abs(entry.x * mapWidth / 100 - 800 - 669) < 1e-9);
  assert.ok(Math.abs(entry.y * mapHeight / 100 - 90) < 1e-9);
});


test('Robo Park connects the paths alongside blocks 25 through 38', () => {
  for (let number = 25; number <= 38; number++) {
    const target = `block-${number}-path`;
    assert.ok(locations.some(node => node.id === target), `missing ${target}`);
    const route = findRoute(nodes, connections, 'student-entry', target);
    assert.ok(route, `no route to ${target}`);
    assert.ok(route.path.includes('robo-path'));
    assert.ok(route.path.includes('block-row-junction'));
  }
  const row = findRoute(nodes, connections, 'block-25-path', 'block-34-path');
  assert.ok(row.path.includes('block-31-path'));
  const curved = findRoute(nodes, connections, 'block-34-path', 'block-38-path');
  assert.ok(curved.path.includes('block-35-path'));
  assert.ok(curved.path.includes('block-36-path'));
  assert.ok(curved.path.includes('block-37-path'));
});


test('blocks 25 and 38 have a direct walking connection', () => {
  const route = findRoute(nodes, connections, 'block-25-path', 'block-38-path');
  assert.deepEqual(route.path, ['block-25-path', 'block-25-west-bend', 'block-38-west-bend', 'block-38-path']);
  const reverse = findRoute(nodes, connections, 'block-38-path', 'block-25-path');
  assert.deepEqual(reverse.path, [...route.path].reverse());
});
