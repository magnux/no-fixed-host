import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceBroadcast, broadcastChart, broadcastEnd, newBroadcast, pressBand, reception, releaseBand } from '../src/arcade/prototypes/tell-them-im-weather.js';

import { accompaniment, broadcastStyles, chordAtBeat } from '../src/arcade/prototypes/broadcast-harmony.js';

function fresh() {
  return { ...newBroadcast(), running: true };
}

function perform(s, lanes) {
  for (const lane of lanes) pressBand(s,lane);
  for (const lane of lanes) releaseBand(s,lane);
  advanceBroadcast(s,.04);
}

test('the four-front score is playable, including every syncopation, double and triple stop', () => {
  const s=fresh();
  assert.equal(broadcastChart[0].time,2.5);
  assert.ok(broadcastChart.some(n=>n.lanes.length===3));
  assert.ok(broadcastChart.some(n=>n.time % .625 === .3125));
  broadcastChart.forEach(note=>{
    advanceBroadcast(s,note.time-s.time);
    perform(s,note.lanes);
  });
  advanceBroadcast(s,broadcastEnd-s.time);
  assert.equal(s.hits,broadcastChart.length);
  assert.equal(s.perfect,s.hits);
  assert.equal(s.best,s.hits);
  assert.equal(s.noise,0);
  assert.equal(reception(s),'complete');
});

test('chord components must overlap, be fresh key edges, and land within the spread', () => {
  const atChord=()=>{
    const s=fresh();
    const note=broadcastChart.find(n=>n.lanes.length===2);
    advanceBroadcast(s,note.time);
    return [s,note.lanes];
  };
  let [s,[a,b]]=atChord();
  pressBand(s,a);pressBand(s,a);
  advanceBroadcast(s,.05);
  pressBand(s,b);
  advanceBroadcast(s,.04);
  assert.equal(s.hits,1);
  assert.equal(s.flash.text,'Perfect');
  [s,[a,b]]=atChord();
  pressBand(s,a);releaseBand(s,a);pressBand(s,b);
  assert.equal(s.flash.text,'Split chord');
  assert.equal(s.hits,0);
  [s,[a,b]]=atChord();
  pressBand(s,a);advanceBroadcast(s,.12);pressBand(s,b);
  assert.equal(s.flash.text,'Crossed signal');
  assert.equal(s.hits,0);
});

test('radio rejects wrong bands, extra keys, early taps and an idle transmission', () => {
  const s=fresh();
  pressBand(s,0);releaseBand(s,0);
  assert.equal(s.noise,0,'the count-in does not penalize a warm-up');
  broadcastChart.forEach(note=>{
    advanceBroadcast(s,note.time-s.time);
    perform(s,[0,1,2,3]);
  });
  assert.equal(s.hits,0);
  assert.equal(reception(s),'failed');
  const idle=fresh();
  advanceBroadcast(idle,broadcastEnd);
  assert.equal(idle.misses,broadcastChart.length);
  assert.equal(reception(idle),'failed');
  const offbeat=fresh();
  advanceBroadcast(offbeat,broadcastChart[0].time+.1);
  perform(offbeat,[0]);
  assert.equal(offbeat.hits,1);
  assert.equal(offbeat.perfect,0);
  advanceBroadcast(offbeat,.1);perform(offbeat,[1]);
  assert.equal(offbeat.noise,1);
});

test('partial reception is scored separately, with rhythm timing independent of frame rate', () => {
  const s=fresh();
  for(const note of broadcastChart.slice(0,18)) {
    while(note.time-s.time>.031) advanceBroadcast(s,.031);
    advanceBroadcast(s,note.time-s.time);perform(s,note.lanes);
  }
  advanceBroadcast(s,broadcastEnd);
  assert.equal(s.hits,18);
  assert.equal(reception(s),'partial');
});

test('each genre has a playable scored chart, voiced changes and its own band', () => {
  const bands=new Set(),charts=new Set();
  for(const [index,style] of broadcastStyles.entries()) {
    const s=newBroadcast(3,index); s.running=true;
    for(const note of s.chart){
      advanceBroadcast(s,note.time-s.time);perform(s,note.lanes);
      assert.ok(note.chord.keys.length>=3);
      assert.equal(note.chord,chordAtBeat(style,(note.time-2.5)/.625+1e-6));
    }
    advanceBroadcast(s,s.end);
    assert.equal(s.hits,s.chart.length,style.id);
    assert.equal(reception(s),'complete');
    const accompanimentNotes=Array.from({length:style.beats*12},(_,step)=>accompaniment(style,step)).filter(Boolean);
    const instruments=[...new Set(accompanimentNotes.map(n=>n.voice))].sort().join(',');
    assert.ok(!bands.has(instruments),style.id+' has a distinct ensemble');bands.add(instruments);
    const shape=s.chart.map(note=>note.time+'='+note.lanes.join('')).join(' ');
    assert.ok(!charts.has(shape));charts.add(shape);
  }
  const blues=broadcastStyles.find(s=>s.id==='blues'),waltz=broadcastStyles.find(s=>s.id==='classical');
  assert.equal(blues.chords.length,12);
  assert.deepEqual([...new Set(blues.chords.map(c=>c.symbol))],['A7','D7','E7']);
  assert.deepEqual(blues.chords[0].keys.map(n=>n%12).sort((a,b)=>a-b),[1,4,7,9]);
  assert.equal(waltz.meter,3);
  assert.deepEqual(waltz.chords.slice(-2).map(c=>c.symbol),['G7','C']);
});
