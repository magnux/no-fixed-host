import { candidates, pulseJump, selectRelay, startJump, tickJump } from '../../migration.js';
import { createMigrationView } from '../migration-scene.js';

export default function mount(api) {
  const packet = startJump(api.random);
  const { layers, links } = packet.mesh;
  api.scoreFrom(() => packet.hop / (layers.length - 1));
  const choose = index => { if (api.acceptsInput()) selectRelay(packet, index); };
  function pulse() {
    if (!api.acceptsInput()) return;
    pulseJump(packet);
    api.sfx?.('hold');
  }
  const view = createMigrationView(api.stage, () => packet, choose, pulse);
  api.onCleanup(() => view.destroy(true));
  const routes = Array.from({ length: 3 }, (_, index) => api.action('', () => choose(index)));
  api.action('Pulse uplink', pulse, { primary: true });
  api.setStatus('Choose a relay by name or number. Tap {Space} rapidly to launch, then pulse to stay near the wire and avoid the rings. Skaters follow a wire, orbiters circle and listeners sweep vertically.');
  api.onKey(event => {
    if (/^[1-3]$/.test(event.key)) {
      event.preventDefault();
      choose(candidates(packet)[Number(event.key)-1]);
    }
    else if (['ArrowDown', 'ArrowUp'].includes(event.code)) {
      event.preventDefault();
      const options = candidates(packet);
      if (!event.repeat && options.length) choose(options[(options.indexOf(packet.choice) + (event.code === 'ArrowDown' ? 1 : -1) + options.length) % options.length]);
    }
    else if (event.code === 'Space') { event.preventDefault(); if (!event.repeat) pulse(); }
  });
  api.frame(dt => {
    tickJump(packet, dt);
    if (packet.outcome !== 'active') {
      api.finish(packet.outcome === 'complete' ? 'complete' : packet.hop ? 'partial' : 'failed',
        packet.reason || 'All links crossed. Haven answers.', {gameOver: packet.outcome !== 'complete'});
      return;
    }
    const available = candidates(packet);
    routes.forEach((button, index) => {
      button.hidden = !available.includes(index);
      button.disabled = packet.phase !== 'docked';
      const relay = layers[packet.hop+1]?.[index];
      const title = relay ? api.keyLabel('Digit' + (available.indexOf(index)+1)) + ' · ' + relay.name : '';
      if (button.textContent !== title) button.textContent = title;
      button.setAttribute('aria-pressed', String(index === packet.choice));
    });
    api.setHud(`Links ${packet.hop}/${links.length} · Charge ${Math.round(packet.energy)}% · ${Math.ceil(packet.limit-packet.elapsed)}s`);
  });
}
