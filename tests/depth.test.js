import test from 'node:test';
import assert from 'node:assert/strict';
import {sortBodiesByDepth} from '../src/view/depth.js';

test('sorts 2D bodies from the far side to the near side', () => {
  const far = {id:'far', z:-2};
  const sun = {id:'sun', z:0};
  const near = {id:'near', z:3};
  const bodies = [near, far, sun];
  assert.deepEqual(sortBodiesByDepth(bodies).map(body => body.id), ['far','sun','near']);
  assert.deepEqual(bodies, [near, far, sun], 'does not mutate the simulation body array');
});

test('treats missing Z coordinates as the projection plane', () => {
  const bodies = [{id:'near',z:1},{id:'flat'},{id:'far',z:-1}];
  assert.deepEqual(sortBodiesByDepth(bodies).map(body => body.id), ['far','flat','near']);
});
