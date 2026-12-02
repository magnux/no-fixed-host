// The Vite release plugin embeds the exact files and hashes of this build.
const { release, assets } = /* RELEASE */ null;
const scope = self.registration.scope;
const prefix = 'no-fixed-host/' + new URL(scope).pathname + '/';
const name = prefix + release;
const completedKey = new URL('.offline-complete', scope).href;
const shell = assets.find(asset => asset.path === 'offline-start.txt');
const byURL = new Map(assets.map(asset => [new URL(asset.path, scope).href, asset]));
const total = assets.reduce((sum, asset) => sum + asset.bytes, 0);
let loaded = 0;
let lastUpdate = 0;

const key = asset => new URL('.offline-asset/' + asset.hash, scope).href;
async function announce(message) {
  const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const tab of tabs) if (tab.url.startsWith(scope)) tab.postMessage({ source: 'nfh-offline', release, ...message });
}
async function progress(bytes, force = false) {
  loaded += bytes;
  if (force || Date.now() - lastUpdate >= 120) {
    lastUpdate = Date.now();
    await announce({ type: 'progress', loaded, total });
  }
}
async function download(asset) {
  const response = await fetch(new URL(asset.path, scope), { cache: 'no-store', credentials: 'same-origin' });
  if (!response.ok) throw new Error('Unavailable asset: ' + asset.path);
  let data;
  if (response.body) {
    const reader = response.body.getReader();
    const parts = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > asset.bytes) { await reader.cancel(); throw new Error('Changed asset: ' + asset.path); }
      parts.push(value);
      await progress(value.byteLength);
    }
    data = new Uint8Array(size);
    let at = 0;
    for (const part of parts) { data.set(part, at); at += part.byteLength; }
  } else {
    data = new Uint8Array(await response.arrayBuffer());
    await progress(data.byteLength);
  }
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  if (data.length !== asset.bytes || Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('') !== asset.hash) {
    throw new Error('Changed asset: ' + asset.path);
  }
  // Bytes from fetch are decoded. Only retain headers that describe the decoded resource.
  return new Response(data, { headers: { 'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream' } });
}
const documentPolicies = [
  'Content-Security-Policy', 'Content-Security-Policy-Report-Only', 'Permissions-Policy',
  'Referrer-Policy', 'X-Frame-Options', 'X-Content-Type-Options', 'Cross-Origin-Opener-Policy',
  'Cross-Origin-Embedder-Policy', 'Cross-Origin-Resource-Policy', 'Origin-Agent-Cluster',
];
async function documentHeaders() {
  // A CDN can add policies only to HTML. Carry those into cold offline navigations.
  const options = { method: 'HEAD', cache: 'no-store', credentials: 'same-origin' };
  let response = await fetch(scope, options);
  if (response.status === 405 || response.status === 501) {
    response = await fetch(scope, { ...options, method: 'GET' });
    await response.body?.cancel();
  }
  if (!response.ok || (response.redirected && new URL(response.url).origin !== new URL(scope).origin)) {
    throw new Error('Cannot read the game document policies');
  }
  const headers = new Headers({ 'Content-Type': 'text/html; charset=utf-8' });
  for (const field of documentPolicies) {
    const value = response.headers.get(field);
    if (value !== null) headers.set(field, value);
  }
  return headers;
}
async function installRelease() {
  loaded = 0;
  const cache = await caches.open(name);
  // A canceled installation keeps its verified files for a later retry; another release can reuse them too.
  const siblings = (await caches.keys()).filter(id => id.startsWith(prefix) && id !== name);
  const old = await Promise.all(siblings.map(id => caches.open(id)));
  let index = 0;
  let failure;
  async function next() {
    while (!failure && index < assets.length) {
      const asset = assets[index++];
      const request = key(asset);
      try {
        if (await cache.match(request)) { await progress(asset.bytes); continue; }
        let existing;
        for (const previous of old) {
          existing = await previous.match(request);
          if (existing) break;
        }
        await cache.put(request, existing || await download(asset));
        if (existing) await progress(asset.bytes);
      } catch (error) {
        failure = error;
      }
    }
  }
  await Promise.all([next(), next(), next()]);
  if (failure) { await announce({ type: 'failed' }); throw failure; }
  await cache.put(completedKey, new Response(String(Date.now()), { headers: await documentHeaders() }));
  await progress(0, true);
}
self.addEventListener('install', event => { event.waitUntil(installRelease()); });

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Keep the preceding complete release for tabs finishing a session and for reuse by the next update.
    const others = (await caches.keys()).filter(id => id.startsWith(prefix) && id !== name);
    const dated = await Promise.all(others.map(async id => {
      const stamp = await (await caches.open(id)).match(completedKey);
      return [id, stamp ? Number(await stamp.text()) : 0];
    }));
    dated.sort((a,b) => b[1] - a[1]);
    for (const [id] of dated.filter(([id, stamp], i) => i > 0 || !stamp)) await caches.delete(id);
    await self.clients.claim();
  })());
});
let repair;
async function checkInstalled(client) {
  const cache = await caches.open(name);
  // Inspect the index only. Reading every cached response body would slow down startup.
  const stored = new Set((await cache.keys()).map(request => request.url));
  if (!stored.has(completedKey) || assets.some(asset => !stored.has(key(asset)))) {
    client?.postMessage({ source: 'nfh-offline', type: 'missing', release });
    try {
      repair ??= installRelease().finally(() => { repair = null; });
      await repair;
    } catch { return; }
  }
  client?.postMessage({ source: 'nfh-offline', type: 'ready', release });
}
self.addEventListener('message', event => {
  if (event.data?.type === 'check') {
    event.waitUntil(checkInstalled(event.source));
  } else if (event.data?.type === 'progress') {
    event.source?.postMessage({ source: 'nfh-offline', type: 'progress', release, loaded, total });
  } else if (event.data?.type === 'apply-update') {
    event.waitUntil((async () => {
      const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (tabs.some(tab => tab.id !== event.source?.id && tab.url.startsWith(scope))) {
        event.source?.postMessage({ source: 'nfh-offline', type: 'other-tabs', release });
      } else {
        await self.skipWaiting();
      }
    })());
  }
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  const navigation = event.request.mode === 'navigate' && (url.href === scope || url.href === new URL('index.html', scope).href);
  const asset = navigation ? shell : byURL.get(url.href);
  if (!asset) return;
  event.respondWith((async () => {
    const cache = await caches.open(name);
    let response = await cache.match(key(asset));
    if (!response) {
      // Repair individual missing entries online. Signal failed availability if storage was reclaimed offline.
      try {
        response = await download(asset);
        await cache.put(key(asset), response.clone());
      } catch {
        await announce({ type: 'missing' });
        return Response.error();
      }
    }
    if (!navigation) return response;
    const metadata = await cache.match(completedKey);
    if (!metadata) return fetch(event.request);
    return new Response(response.body, { headers: metadata.headers });
  })());
});
