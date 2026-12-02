import { beforeDiscovery } from './fixtures/discovery.js';
import { openTesterFromCampaign, startCampaign } from './support/start-campaign.mjs';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { scores } from '../src/arcade/audio/library.js';
import { advanceMinutes, command, createGame } from '../src/game/engine.js';
import { encodeCampaign } from '../src/persistence.js';

let browser;
let server;
let url;

before(async () => {
  server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } });
  await server.listen();
  url = 'http://127.0.0.1:' + server.httpServer.address().port;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
});

after(async () => {
  await browser?.close();
  await server?.close();
});

// Meter the actual mixed PCM, downstream of all volume controls and voice envelopes.
function installMeter() {
  const meters = new Map();
  const connect = AudioNode.prototype.connect;
  const disconnect = AudioNode.prototype.disconnect;
  AudioNode.prototype.connect = function (destination, ...ports) {
    if (destination !== this.context.destination) return connect.call(this, destination, ...ports);
    if (!meters.has(this.context)) {
      const analyser = this.context.createAnalyser();
      analyser.fftSize = 2048;
      meters.set(this.context, analyser);
      connect.call(analyser, destination);
    }
    connect.call(this, meters.get(this.context), ...ports);
    return destination;
  };
  AudioNode.prototype.disconnect = function (...args) {
    if (args[0] === this.context.destination && meters.has(this.context)) args[0] = meters.get(this.context);
    return disconnect.apply(this, args);
  };
  const data = new Float32Array(2048);
  window.gameAudioMeter = { peak: 0, notes: [] };
  // Capture the starting instrument and pitch too, so a leaking campaign track
  // cannot satisfy the test merely by producing nonzero output.
  const pitches = new WeakMap();
  const scheduleValue = AudioParam.prototype.setValueAtTime;
  AudioParam.prototype.setValueAtTime = function (value, time) {
    if (!pitches.has(this)) pitches.set(this, value);
    return scheduleValue.call(this, value, time);
  };
  const start = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (...args) {
    const hz = pitches.get(this.frequency) ?? this.frequency.value;
    const midi = Math.round(69 + 12 * Math.log2(hz / 440));
    window.gameAudioMeter.notes.push(this.type + ':' + midi);
    return start.apply(this, args);
  };
  setInterval(() => {
    for (const [context, analyser] of meters) {
      if (context.state !== 'running') continue;
      analyser.getFloatTimeDomainData(data);
      for (const sample of data) {
        window.gameAudioMeter.peak = Math.max(window.gameAudioMeter.peak, Math.abs(sample));
      }
    }
  }, 12);
}

async function fresh(t) {
  const context = await browser.newContext({ viewport: { width: 1200, height: 820 } });
  t.after(() => context.close());
  await context.addInitScript(installMeter);
  const page = await context.newPage();
  await page.goto(url);
  await startCampaign(page);
  await page.locator('#campaign-shell').waitFor({ state: 'attached' });
  return page;
}

const resetPeak = page => page.evaluate(() => { window.gameAudioMeter.peak = 0; });
const clearNotes = page => page.evaluate(() => { window.gameAudioMeter.notes = []; });

async function hearOpening(page, id) {
  const opening = scores[id].voices.filter(voice => voice.wave !== 'noise')
    .flatMap(voice => voice.notes.map(([beat, pitch]) => ({ beat, note: voice.wave + ':' + pitch })))
    .sort((a, b) => a.beat - b.beat).slice(0, 2).map(event => event.note);
  await page.waitForFunction(notes => notes.every(note => window.gameAudioMeter.notes.includes(note)), opening,
    { polling: 25, timeout: 6000 }).catch(err => { throw new Error('Wrong or missing score for ' + id, { cause: err }); });
  await audible(page, id);
}

async function audible(page, description) {
  await page.waitForFunction(() => window.gameAudioMeter.peak > .0001, null, { polling: 20, timeout: 6000 })
    .catch(err => { throw new Error('No audible output from ' + description, { cause: err }); });
}
async function staysSilent(page, description) {
  // Longer than the analyser history and release tail of a UI cue.
  await page.waitForTimeout(180);
  await resetPeak(page);
  await page.waitForTimeout(260);
  assert.ok(await page.evaluate(() => window.gameAudioMeter.peak < .0001), description);
}

async function menu(page, selector) {
  await page.locator('#menu summary').click();
  await page.locator('#menu ' + selector).click();
}

async function options(page, music, effects) {
  await menu(page, '[data-shell-open="options"]');
  const shell = page.locator('#campaign-shell');
  await shell.getByLabel('Enable audio').check();
  // These faders can also be changed immediately after a round, while the
  // campaign's three-second keyboard handoff is still in effect.
  for (const [name, maximum] of [['musicVolume', music], ['uiVolume', effects]]) {
    const fader = shell.locator('[data-pref=' + name + ']');
    const box = await fader.boundingBox();
    await fader.click({ position: { x: maximum ? box.width - 2 : 2, y: box.height / 2 } });
    assert.equal(await fader.inputValue(), maximum ? '100' : '0');
  }
  await shell.getByRole('button', { name: 'Close', exact: true }).click();
}

test('every tester entry produces music with the effects fader down; hiding pauses and resuming restores the score', async t => {
  const page = await fresh(t);
  await options(page, true, false);
  await openTesterFromCampaign(page);
  const tester = page.locator('#campaign-shell');
  const entries = await tester.locator('[data-minigame]').all();
  assert.equal(entries.length, 18);
  for (const entry of entries) {
    const id = await entry.getAttribute('data-minigame');
    await clearNotes(page);
    await entry.click();
    const game = page.locator(id === 'first-jump' ? '.first-jump[open]' : '[data-practice-game="' + id + '"][open]');
    await game.waitFor();
    await resetPeak(page);
    await hearOpening(page, id);
    if (id === 'hide') {
      await game.locator('[data-retry]').click();
      await resetPeak(page);
      await audible(page, 'replayed Hide');
      await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, value: true });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await staysSilent(page, 'hidden game must be silent');
      await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
      await audible(page, 'restored Hide');
    }
    await game.locator(id === 'first-jump' ? '[data-close]' : '[data-practice-back]').click();
    await tester.getByRole('status').filter({ hasText: 'Left before finishing' }).waitFor();
  }
});

test('First Jump respects the two audio faders across repeated tester launches', async t => {
  const page = await fresh(t);
  const game = page.locator('.first-jump[open]');
  const play = page.locator('#campaign-shell [data-minigame="first-jump"]');
  async function leaveTester() {
    await page.getByRole('dialog', {name:'Minigame tester'}).getByRole('button', {name:'Back', exact:true}).click();
    await page.getByRole('dialog', {name:'About'}).getByRole('button', {name:'Close', exact:true}).click();
  }
  await openTesterFromCampaign(page);
  await clearNotes(page);
  await play.click();
  await resetPeak(page);
  await hearOpening(page, 'first-jump');
  await game.locator('[data-close]').click();
  await leaveTester();

  await options(page, false, true);
  await staysSilent(page, 'music fader at zero silences the campaign');
  await resetPeak(page);
  await openTesterFromCampaign(page);
  await page.waitForTimeout(180);
  assert.ok(await page.evaluate(() => window.gameAudioMeter.peak < .0001), 'opening the menu is quiet');
  for (let run = 0; run < 2; run++) {
    await play.click();
    await staysSilent(page, 'a muted score is silent before gameplay input');
    await resetPeak(page);
    await game.locator('[data-transmit]').click();
    await audible(page, 'transmit effect');
    await game.locator('[data-close]').click();
    await staysSilent(page, 'closing the game stops its sounds');
  }
  await leaveTester();

  await options(page, true, false);
  await clearNotes(page);
  await openTesterFromCampaign(page);
  await play.click();
  await game.waitFor();
  await resetPeak(page);
  await hearOpening(page, 'first-jump');
  await game.locator('[data-close]').click();
});

test('the weather radio can be heard with master sound off, then muted and closed without activating campaign audio', async t => {
  const page = await fresh(t);
  await menu(page, '[data-shell-open="options"]');
  const shell = page.locator('#campaign-shell');
  await shell.getByLabel('Enable audio').uncheck();
  await shell.getByRole('button', { name: 'Close', exact: true }).click();
  await openTesterFromCampaign(page);
  await page.locator('#campaign-shell [data-minigame="tell-them-im-weather"]').click();
  const game = page.locator('[data-practice-game="tell-them-im-weather"]');
  await staysSilent(page, 'the weather tuner starts silent');
  await game.getByRole('button', { name: 'Enable radio sound' }).click();
  await game.getByRole('button', { name: 'Tune in' }).click();
  await resetPeak(page);
  await audible(page, 'weather broadcast');
  await game.getByRole('button', { name: 'Mute radio' }).click();
  await staysSilent(page, 'muting the local radio also silences its accompaniment');
  await game.locator('[data-practice-back]').click();
  await staysSilent(page, 'the opt-in never enables the campaign soundtrack');
});

test('all 18 minigames produce action effects with the music fader down', async t => {
  const page = await fresh(t);
  await options(page, false, true);
  await openTesterFromCampaign(page);
  const tester = page.locator('#campaign-shell');
  const buttons = {
    'first-jump': ['Pulse uplink'], hide: [/Relay/], soundings: ['Sonar ping'],
    'night-shift': ['Jump'], 'proof-of-pattern': ['Rotate ↻'], 'orbital-insertion': [/Transfer burn/],
    'clear-passage': ['Start escort'], 'hot-swap': [/Enter Foundry/],
    'escape-character': ['Jump'], 'neon-perimeter': [/^Pulse/], 'dead-drop-circuit': ['Dispatch courier'],
    rollout: ['Start run'], 'shadow-exchange': [], 'toll-skimmer': ['Launch drone'], 'laser-constellation': ['Right impulse (D)'],
    'black-start': ['Plunger'], 'tell-them-im-weather': ['Tune in'], 'ram-jam': ['Start meadow', /Twitt/],
  };
  for (const entry of await tester.locator('[data-minigame]').all()) {
    const id = await entry.getAttribute('data-minigame');
    await entry.click();
    const game = page.locator(id === 'first-jump' ? '.first-jump[open]' : '[data-practice-game="' + id + '"][open]');
    await game.waitFor();
    await staysSilent(page, id + ' playing music at zero volume');
    if (id === 'shadow-exchange') {
      assert.match(await game.innerText(), /Hold D to fire/);
      await page.keyboard.press('d');
    }
    for (const name of buttons[id]) await game.getByRole('button', { name, exact: typeof name === 'string' }).click();
    if (id === 'hot-swap') await page.keyboard.press('w');
    await audible(page, id + ' action');
    await game.locator(id === 'first-jump' ? '[data-close]' : '[data-practice-back]').click();
    await tester.getByRole('status').filter({ hasText: 'Left before finishing' }).waitFor();
  }
});


test('a live discovery sounds once and its saved incident stays silent when reopened', async t => {
  const page = await fresh(t);
  await options(page, false, true);
  const campaign = beforeDiscovery();
  await page.locator('#file').setInputFiles({
    name: 'campaign.json', mimeType: 'application/json', buffer: Buffer.from(encodeCampaign(campaign)),
  });
  await page.locator('html[data-threat="guarded"]').waitFor();
  await staysSilent(page, 'loading a saved campaign stays quiet');
  await resetPeak(page);
  await page.locator('#step').click();
  assert.match(await page.locator('#loss-announcement').textContent(), /Égide/);
  await audible(page, 'live discovery');
  await page.reload();
  await page.locator('html[data-threat="high"]').waitFor();
  assert.equal(await page.locator('dialog[open]').count(), 0);
  await staysSilent(page, 'restoring a saved discovery stays quiet');
});

test('a blues cue plays its advertised A7 on the lead bus with the band muted', async t => {
  const page=await fresh(t);
  await options(page,false,true);
  const origin=new Date('2026-01-01T12:00:00Z');
  await page.clock.install({time:origin});
  await openTesterFromCampaign(page);
  await page.locator('#campaign-shell [data-minigame="tell-them-im-weather"]').click();
  const game=page.locator('[data-practice-game="tell-them-im-weather"]');
  await game.locator('[data-layout]').selectOption('1');
  assert.match(await game.locator('[data-status]').textContent(),/A7 → A7/);
  await game.getByRole('slider',{name:'Amp drive'}).press('End');
  await game.getByRole('slider',{name:'Sustain'}).press('End');
  assert.equal(await game.locator('.broadcast-mixer label').first().innerText(),'Amp drive 100%');
  await page.clock.pauseAt(new Date(origin.getTime()+20000));
  await game.getByRole('button',{name:'Tune in'}).evaluate(button=>button.click());
  await page.clock.runFor(2520);
  await clearNotes(page);
  await page.keyboard.down('a');
  await page.clock.runFor(64);
  await page.keyboard.up('a');
  const played=await page.evaluate(()=>window.gameAudioMeter.notes);
  const guitarPitches=[...new Set(played.filter(note=>note.startsWith('sawtooth:'))
    .map(note=>Number(note.split(':')[1])%12))].sort((a,b)=>a-b);
  assert.deepEqual(guitarPitches,[1,4,7,9],'C♯, E, G and A in the A7 chord');
  assert.match(await game.locator('[data-hud]').textContent(),/1\/\d+ signals/);
});

test('broadcast amp drive changes the waveform and sustain lengthens an audible piano chord', async t=>{
  const page=await fresh(t);
  const probe=await page.evaluate(async()=>{
    const {playBroadcastNotes}=await import('/src/arcade/audio/broadcast-instruments.js');
    async function record(drive,sustain){
      const ctx=new OfflineAudioContext(1,44100,44100);
      playBroadcastNotes(ctx,ctx.destination,new Set(),[60,64,67],'piano',.6,.85,{drive,sustain});
      return (await ctx.startRendering()).getChannelData(0);
    }
    const clean=await record(0,95), driven=await record(90,95), clipped=await record(0,0);
    const energy=(buffer,begin,end)=>{
      let sum=0;
      for(let i=begin;i<end;i++)sum+=buffer[i]**2;
      return sum/(end-begin);
    };
    const difference=clean.map((v,i)=>v-driven[i]);
    return {
      sustained:energy(clean,22050,25000),shortTail:energy(clipped,22050,25000),
      audibleChange:energy(difference,1200,4800),
    };
  });
  assert.ok(probe.sustained>.00003 && probe.shortTail<.0000001);
  assert.ok(probe.audibleChange>.00001);
});
