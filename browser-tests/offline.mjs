// End-to-end flight check on a built release, including a complete browser shutdown.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { build, preview } from 'vite';
import { chromium } from 'playwright';
import { openTesterFromCampaign, startCampaign } from './support/start-campaign.mjs';

test('a closed browser can reopen a campaign and start an unplayed game without the server', async t => {
  const dir = await mkdtemp(join(tmpdir(),'nfh-flight-'));
  t.after(() => rm(dir,{recursive:true,force:true}));
  const output = join(dir,'dist');
  await build({logLevel:'error',build:{outDir:output,emptyOutDir:true}});
  const server = await preview({logLevel:'error',build:{outDir:output},preview:{host:'127.0.0.1',port:0}});
  const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/';
  const closeServer = () => new Promise(resolve => server.httpServer.close(resolve));
  t.after(async () => { if (server.httpServer.listening) await closeServer(); });
  const profile = join(dir,'profile');
  const options = {executablePath:process.env.CHROMIUM_EXECUTABLE_PATH, locale:'en-US'};
  let date;
  const first = await chromium.launchPersistentContext(profile, options);
  try {
    const page = await first.newPage();
    await page.goto(url);
    await page.getByText('Ready for offline play.',{exact:false}).waitFor();
    await startCampaign(page);
    await page.locator('#step').click();
    date = await page.locator('#game-date').innerText();
  } finally { await first.close(); }
  await closeServer();
  const flight = await chromium.launchPersistentContext(profile, {...options,offline:true});
  try {
    const page = await flight.newPage();
    await page.goto(url);
    await page.locator('#menu summary').waitFor();
    assert.equal(await page.locator('#game-date').innerText(), date);
    await openTesterFromCampaign(page);
    await page.getByRole('button',{name:'Play Hide',exact:true}).click();
    await page.getByRole('button',{name:'Back to tester'}).waitFor();
    await page.locator('[data-player]').first().waitFor();
  } finally { await flight.close(); }
});
