import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { createGame } from '../src/game/engine.js';
import { ORIGINS, suggestedOrigin } from '../src/game/origins.js';
import { originCopy } from '../src/ui/origin-copy.js';
import { placeById } from '../src/game/places.js';
import { CAMPAIGN_STORAGE_KEY, encodeCampaign, GAME_VERSION } from '../src/persistence.js';

let browser;
let server;
let url;
before(async () => {
  server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false } });
  await server.listen();
  url = 'http://127.0.0.1:' + server.httpServer.address().port;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
});
after(async () => {
  await browser?.close();
  await server?.close();
});

async function visit(t, { width = 1280, save = null } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 780 } });
  t.after(() => context.close());
  const page = await context.newPage();
  if (save) {
    await page.addInitScript(({ key, initial }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, initial);
    }, { key: CAMPAIGN_STORAGE_KEY, initial: JSON.stringify(save) });
  }
  await page.goto(url);
  await page.locator('html:not([data-booting]) #campaign-shell').waitFor({ state: 'attached' });
  return page;
}
const titleScreen = page => page.getByRole('dialog', { name: 'Title screen' });

test('the first visit opens the illustrated title and a tester trip still leads into the opening chapter', async t => {
  const page = await visit(t, { width: 375 });
  const title = titleScreen(page);
  const start = title.getByRole('button', { name: 'Start campaign' });
  assert.equal(await page.locator('dialog[open]').count(), 1);
  assert.equal(await start.evaluate(el => el === document.activeElement), true);
  assert.equal(await title.getByRole('button', { name: 'New campaign' }).count(), 0);
  assert.equal(await title.getByRole('button', { name: 'Close' }).count(), 0);
  const banner = title.locator('.shell-title-art img');
  await banner.evaluate(img => img.decode());
  assert.ok(await banner.evaluate(img => img.naturalWidth > img.naturalHeight));
  assert.equal(await title.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true);
  // A deliberate choice survives a detour to the tester and back.
  const picker = title.getByRole('combobox', {name:'Campaign origin'});
  await picker.selectOption('university');
  await title.getByRole('button', { name: 'Minigame tester' }).click();
  const tester = page.getByRole('dialog', { name: 'Minigame tester' });
  await tester.getByRole('button', { name: 'Play Hide' }).click();
  await page.getByRole('button', { name: 'Back to tester' }).click();
  await tester.getByRole('button', { name: 'Back', exact: true }).click();
  assert.equal(await picker.inputValue(), 'university');
  await start.click();
  assert.equal(await page.getByRole('heading', { name: 'Borrowed time' }).isVisible(), true);
  await page.getByRole('button', { name: 'Skip / close story' }).click();
  await page.locator('#step').click();
  const date = await page.locator('#game-date').innerText();
  await page.reload();
  await page.locator('html:not([data-booting]) #campaign-shell').waitFor({ state: 'attached' });
  assert.equal(await page.locator('dialog[open]').count(), 0);
  assert.equal(await page.locator('#game-date').innerText(), date);
  await page.keyboard.press('m');
  assert.equal(await title.getByRole('button', { name: 'Resume campaign' }).isVisible(), true);
  assert.equal(await title.getByRole('button', { name: 'New campaign' }).isVisible(), true);
});

test('an update opens the title with its release warning and a fresh paused campaign', async t => {
  const old = JSON.parse(encodeCampaign(createGame(32)));
  old.gameVersion = 'previous-release';
  old.campaign.cash = 85000;
  const page = await visit(t, { save: old });
  const title = titleScreen(page);
  assert.equal(await page.locator('dialog[open]').count(), 1);
  const warning = await title.getByRole('note').innerText();
  assert.match(warning, /different version/);
  assert.ok(warning.includes(GAME_VERSION));
  const fresh = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), CAMPAIGN_STORAGE_KEY);
  assert.equal(fresh.gameVersion, GAME_VERSION);
  assert.equal(fresh.campaign.cash, 1000);
  await page.reload();
  const picker = title.getByRole('combobox', {name:'Campaign origin'});
  await picker.selectOption('meridian');
  await title.getByRole('button', { name: 'Start campaign' }).click();
  await page.getByRole('heading', {name:'The minute of darkness'}).waitFor();
  assert.equal((await campaign(page)).origin.placeId, 'europeNorth/dublin');
  await page.getByRole('button', { name: 'Skip / close story' }).click();
  assert.equal(await page.locator('#pause').getAttribute('aria-pressed'), 'true');
});

const campaign = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)).campaign, CAMPAIGN_STORAGE_KEY);
const story = page => page.getByRole('dialog', {name:'Campaign story'});
const closeStory = page => story(page).getByRole('button', {name:'Skip / close story'}).click();

test('Random hides the story until launch and returns to the same draw after reselecting or reloading', async t => {
  const page = await visit(t);
  const title = titleScreen(page);
  const picker = title.getByRole('combobox', {name:'Campaign origin'});
  const detail = title.locator('[data-title-origin] [aria-live=polite]');
  const initial = await campaign(page);
  const expected = suggestedOrigin(initial.regionSeed);
  const city = placeById(initial.origin.placeId).name;
  assert.equal(initial.originChoice, 'random');
  assert.equal(initial.origin.id, expected);
  assert.equal(await picker.inputValue(), 'random');
  assert.match(await picker.locator('option:checked').innerText(), /random/i);
  const options = await picker.locator('option').evaluateAll(items => items.map(item => item.value));
  assert.equal(options.length, 11);
  assert.deepEqual(options.toSorted(), ['random', ...Object.keys(ORIGINS)].sort());
  assert.equal((await detail.innerText()).includes(city), false);
  const alternative = expected === 'barcelona' ? 'meridian' : 'barcelona';
  await picker.selectOption(alternative);
  assert.equal((await campaign(page)).originChoice, alternative);
  await picker.selectOption('random');
  assert.deepEqual((await campaign(page)).origin, initial.origin);
  await page.reload();
  assert.equal(await picker.inputValue(), 'random');
  assert.equal((await detail.innerText()).includes(city), false);
  await title.getByRole('button', {name:'Start campaign'}).click();
  await story(page).getByRole('heading', {name:originCopy(expected,'en').title}).waitFor();
  const started = await campaign(page);
  assert.deepEqual(started.origin, initial.origin);
  assert.equal(started.originChoice, undefined);
  assert.equal(started.awaitingOrigin, undefined);
});

const openingCities = {
  rainbank:'Portland', meridian:'Dublin', parallax:'Taipei', barcelona:'Barcelona', university:null,
  funicular:'Valparaíso', planetarium:'Cape Town', animation:'Chennai', greenhouse:'Muscat', chess:'Hobart',
};
for (const [id, expectedCity] of Object.entries(openingCities)) {
  test('the ' + id + ' origin launches its host and replays its chapter after reload', async t => {
    const page = await visit(t);
    const title = titleScreen(page);
    const picker = title.getByRole('combobox', {name:'Campaign origin'});
    const {title:heading, pages} = originCopy(id, 'en');
    await picker.selectOption(id);
    const preview = await title.locator('[data-title-origin] [aria-live=polite]').innerText();
    const chosen = await picker.locator('option:checked').innerText();
    await title.getByRole('button', {name:'Start campaign'}).click();
    const active = story(page);
    await active.getByRole('heading', {name:heading}).waitFor();
    assert.equal(await active.locator('p').textContent(), pages[0]);
    await active.getByRole('button', {name:'Next'}).click();
    assert.equal(await active.locator('p').textContent(), pages[1]);
    const saved = await campaign(page);
    const place = placeById(saved.origin.placeId);
    assert.ok(place && chosen.endsWith(place.name));
    assert.ok(preview.includes(place.name));
    assert.ok((await active.innerText()).includes(place.name));
    assert.equal(saved.origin.id,id);
    if (expectedCity) assert.equal(place.name,expectedCity);
    assert.equal(saved.sites[0].name,ORIGINS[id].host);
    assert.equal(saved.sites[0].placeId,place.id);
    assert.equal(saved.sites[0].region,place.region);
    assert.equal(saved.cash,1000);
    assert.equal(saved.sites.length,1);
    assert.equal(saved.awaitingOrigin,undefined);
    assert.equal(saved.originChoice,undefined);
    await closeStory(page);
    await page.reload();
    await page.getByRole('button', {name:'Activity',exact:true}).click();
    await page.getByRole('button', {name:'Read story',exact:true}).click();
    assert.ok(await active.getByRole('heading', {name:heading}).isVisible());
    assert.equal(await active.locator('p').textContent(),pages[0]);
    assert.deepEqual((await campaign(page)).origin, saved.origin);
  });
}

test('new campaign origin changes only on confirmation; importing the export restores its original chapter', async t => {
  const page = await visit(t);
  const title = titleScreen(page);
  await title.getByRole('combobox', {name:'Campaign origin'}).selectOption('barcelona');
  await title.getByRole('button', {name:'Start campaign'}).click();
  await closeStory(page);
  await page.locator('#step').click();
  const original = await campaign(page);
  await page.keyboard.press('l');
  const library = page.getByRole('dialog', {name:'Save library'});
  const download = page.waitForEvent('download');
  await library.getByRole('button', {name:'Export save'}).click();
  const bytes = await readFile(await (await download).path());
  assert.deepEqual(JSON.parse(bytes).campaign, original);
  await library.getByRole('button', {name:'Close',exact:true}).click();

  const reset = page.getByRole('dialog', {name:'Start a new campaign?'});
  for (const cancel of [true,false]) {
    await page.keyboard.press('m');
    await title.getByRole('button', {name:'New campaign'}).click();
    const picker = reset.getByRole('combobox', {name:'Campaign origin'});
    assert.equal(await picker.inputValue(), 'random');
    await picker.selectOption('parallax');
    if (cancel) {
      await reset.getByRole('button', {name:'Keep playing'}).click();
      assert.deepEqual(await campaign(page),original);
    } else {
      await reset.getByRole('button', {name:'Start new campaign'}).click();
      await story(page).getByRole('heading', {name:'Room tone'}).waitFor();
      const replacement = await campaign(page);
      assert.deepEqual(replacement.origin,{id:'parallax',placeId:'asia/taipei'});
      assert.equal(replacement.hour,0);
      assert.equal(replacement.minute,0);
      await closeStory(page);
    }
  }

  // Starting over without making a choice must resolve the new campaign's draw.
  await page.keyboard.press('m');
  await title.getByRole('button', {name:'New campaign'}).click();
  assert.equal(await reset.getByRole('combobox', {name:'Campaign origin'}).inputValue(), 'random');
  await reset.getByRole('button', {name:'Start new campaign'}).click();
  const randomStart = await campaign(page);
  const originId = suggestedOrigin(randomStart.regionSeed);
  assert.equal(randomStart.origin.id, originId);
  assert.equal(randomStart.originChoice, undefined);
  await story(page).getByRole('heading', {name:originCopy(originId, 'en').title}).waitFor();
  await closeStory(page);

  await page.keyboard.press('l');
  const file = page.waitForEvent('filechooser');
  await library.getByRole('button', {name:'Import save'}).click();
  await (await file).setFiles({name:'barcelona.json',mimeType:'application/json',buffer:bytes});
  await page.getByText('Campaign imported.',{exact:true}).waitFor();
  assert.deepEqual(await campaign(page),original);
  await page.getByRole('button', {name:'Activity',exact:true}).click();
  await page.getByRole('button', {name:'Read story',exact:true}).click();
  assert.ok(await story(page).getByRole('heading',{name:'One cell remembers'}).isVisible());
});

test('a checkpoint saved before starting restores the selected origin and lets the player finish choosing', async t => {
  const page = await visit(t);
  const title = titleScreen(page);
  const picker = title.getByRole('combobox', {name:'Campaign origin'});
  await picker.selectOption('meridian');
  await page.reload();
  assert.equal(await picker.inputValue(),'meridian');
  await title.getByRole('button',{name:'Save library'}).click();
  const library = page.getByRole('dialog',{name:'Save library'});
  await library.getByLabel('Name this checkpoint').fill('Before the blackout');
  await library.getByRole('button',{name:'Save checkpoint',exact:true}).click();
  const checkpoint = library.locator('.shell-slots li').filter({hasText:'Before the blackout'});
  await checkpoint.waitFor();
  await library.getByRole('button',{name:'Back',exact:true}).click();
  await picker.selectOption('rainbank');
  await title.getByRole('button',{name:'Start campaign'}).click();
  await closeStory(page);
  await page.keyboard.press('l');
  await checkpoint.getByRole('button',{name:'Load',exact:true}).click();
  await library.locator('.shell-confirm').getByRole('button',{name:'Load',exact:true}).click();
  assert.equal(await picker.inputValue(),'meridian');
  await picker.selectOption('parallax');
  await title.getByRole('button',{name:'Start campaign'}).click();
  await story(page).getByRole('heading',{name:'Room tone'}).waitFor();
  assert.deepEqual((await campaign(page)).origin, {id:'parallax',placeId:'asia/taipei'});
});

for (const blockingScreen of ['opening chapter','save library']) test('a peer reading the ' + blockingScreen + ' gets the origin chooser after a prelaunch import', async t => {
  const first = await visit(t);
  const title = titleScreen(first);
  const choice = blockingScreen === 'save library' ? 'random' : 'parallax';
  await title.getByRole('combobox',{name:'Campaign origin'}).selectOption(choice);
  const pending = await first.evaluate(key => localStorage.getItem(key), CAMPAIGN_STORAGE_KEY);
  await title.getByRole('button',{name:'Start campaign'}).click();
  if (blockingScreen === 'save library') {
    await closeStory(first);
    await first.keyboard.press('l');
    await first.getByRole('dialog',{name:'Save library'}).waitFor();
  }
  const peer = await first.context().newPage();
  await peer.goto(url);
  await peer.keyboard.press('l');
  const library = peer.getByRole('dialog',{name:'Save library'});
  // Observe the peer's update before dismissing the older UI in this tab.
  const incoming = first.evaluate(key => new Promise(resolve => {
    function onStorage(event) {
      if (event.key !== key || !event.newValue || !JSON.parse(event.newValue).campaign.awaitingOrigin) return;
      window.removeEventListener('storage',onStorage);
      resolve();
    }
    window.addEventListener('storage',onStorage);
  }), CAMPAIGN_STORAGE_KEY);
  const chooseFile = peer.waitForEvent('filechooser');
  await library.getByRole('button',{name:'Import save'}).click();
  await (await chooseFile).setFiles({name:'prelaunch.json',mimeType:'application/json',buffer:Buffer.from(pending)});
  await titleScreen(peer).getByRole('combobox',{name:'Campaign origin'}).waitFor();
  await incoming;
  if (await story(first).isVisible()) await closeStory(first);
  const oldLibrary = first.getByRole('dialog',{name:'Save library'});
  if (await oldLibrary.isVisible()) await oldLibrary.getByRole('button',{name:'Close',exact:true}).click();
  await title.getByRole('combobox',{name:'Campaign origin'}).waitFor({timeout:3000});
  const peerChoice = titleScreen(peer).getByRole('combobox',{name:'Campaign origin'});
  assert.equal(await peerChoice.inputValue(),choice);
  assert.equal(await title.getByRole('combobox',{name:'Campaign origin'}).inputValue(),choice);
  if (choice === 'random') {
    const imported = JSON.parse(pending).campaign;
    assert.equal(imported.origin.id, suggestedOrigin(imported.regionSeed));
    assert.deepEqual((await campaign(first)).origin, imported.origin);
  }
  await title.getByRole('combobox',{name:'Campaign origin'}).selectOption('rainbank');
  await peer.waitForFunction(() => document.querySelector('[data-title-origin] select')?.value === 'rainbank');
  await title.getByRole('button',{name:'Start campaign'}).click();
  await titleScreen(peer).getByRole('button',{name:'Resume campaign'}).waitFor();
  assert.deepEqual((await campaign(peer)).origin,{id:'rainbank',placeId:'coast/portland'});
});
