import test from 'node:test';
import assert from 'node:assert/strict';
import {newField, water, ports, adjacent} from '../src/pages/irrigation.ts';

test('new terraces start dry and have a complete spring-to-wheat solution', () => {
  for (let i=0;i<300;i++) {
    const {tiles,turns}=newField();
    assert.equal(water(tiles,turns).won,false);
    const solved=water(tiles,Array(16).fill(0));
    assert.equal(solved.won,true);
    assert.equal(solved.wet.size,tiles.filter(Boolean).length);
  }
});
test('water cannot cross row boundaries or flow through a disconnected outlet', () => {
  assert.equal(adjacent(3,1),-1);
  assert.equal(adjacent(4,3),-1);
  assert.equal(ports(9,1),3);
  assert.equal(ports(9,4),9);
  const tiles=Array(16).fill(0);
  tiles[0]=10;tiles[15]=10;
  const result=water(tiles,Array(16).fill(0));
  assert.deepEqual([...result.wet],[0]);
  assert.equal(result.won,false);
});
