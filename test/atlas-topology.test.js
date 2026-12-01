import test from 'node:test';
import assert from 'node:assert/strict';
import { earthMarkers } from '../src/ui/atlas-markers.js';
import { regionalLinks, backboneTier } from '../src/ui/atlas-topology.js';

test('map links form a sparse connected graph with deterministic campaign-specific shortcuts', () => {
  const regions = [...Object.keys(earthMarkers), 'orbit', 'moon', 'farReaches', 'transdimensional'];
  for (const n of [0,1,2,4,9,regions.length]) {
    const ids = regions.slice(0,n);
    const links = regionalLinks(ids,127);
    assert.deepEqual(links,regionalLinks([...ids].reverse(),127));
    assert.equal(new Set(links.map(edge => edge.join('/'))).size,links.length);
    assert.ok(links.length <= Math.max(0,n-1 + Math.floor(n/2)));
    if (!n) continue;
    const visited = new Set([ids[0]]);
    for (let i=0; i<n; i++) for (const [a,b] of links) {
      if (visited.has(a) || visited.has(b)) { visited.add(a); visited.add(b); }
    }
    assert.equal(visited.size,n);
  }
  assert.notDeepEqual(regionalLinks(regions,127),regionalLinks(regions,291));
  assert.equal(backboneTier([]),'basic');
  assert.equal(backboneTier(['clusterNetworking']),'switched');
  assert.equal(backboneTier(['internetTrafficManipulation']),'backbone');
  assert.equal(backboneTier(['quantumEntanglement']),'optical');
});
