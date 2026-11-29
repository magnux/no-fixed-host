import assert from 'node:assert/strict';
import test from 'node:test';
import { campaignScore } from '../src/ui/campaign-score.js';
import { scores } from '../src/arcade/audio/scores.js';
import { WEATHER_BPM } from '../src/arcade/tempo.js';

const seconds = score => score.beats * 60 / score.bpm;

function checkArrangement(score) {
  for (const voice of score.voices) {
    let lastOnset = -1;
    for (const [beat, pitch, duration] of voice.notes) {
      assert.ok(beat >= lastOnset && beat < score.beats, score.title + ' note order');
      assert.ok(Number.isFinite(pitch) && duration > 0, score.title + ' note');
      lastOnset = beat;
    }
  }
}

test('campaign score develops three movements across eleven minutes and supplies bar-gated threat voices', () => {
  const score = campaignScore('normal');
  assert.equal(score.title.split(' / ').length, 3);
  assert.equal(seconds(score), 660);
  assert.deepEqual(new Set(score.voices.map(v => v.intensity ?? 0)), new Set([0,1,2]));
  for (const mode of ['normal','victory','defeat']) checkArrangement(campaignScore(mode));
  assert.notEqual(campaignScore('victory').title, campaignScore('defeat').title);
});

test('all eighteen arcade arrangements have individual material, full-length loops and a shared broadcast tempo', () => {
  assert.equal(Object.keys(scores).length,18);
  assert.equal(new Set(Object.values(scores).map(s=>s.title)).size,18);
  for (const score of Object.values(scores)) {
    assert.ok(seconds(score) >= 45 && seconds(score) <= 90, score.title);
    checkArrangement(score);
  }
  assert.equal(scores['tell-them-im-weather'].bpm,WEATHER_BPM);
  assert.equal(WEATHER_BPM,96);
});
