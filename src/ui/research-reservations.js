import { researchAllocation } from '../game/engine.js';
import { dossierFormat } from './dossier-translations.js';
import { hudText } from './hud-translations.js';
import { icon } from './icons.js';

export function mountReservedCompute(container, language, onCommand) {
  const format = dossierFormat(language);
  const label = key => format.label(key);
  const cpu = value => format.number(Math.round(value * 100) / 100) + ' CPU';
  const panel = document.createElement('section');
  panel.className = 'reserved-compute';
  panel.setAttribute('aria-labelledby', 'reserved-compute-title');
  panel.innerHTML = `<header><h3 id="reserved-compute-title">${icon('cpu')}${hudText('Reserved compute', language)}</h3>
    <small data-field="taskInfo" data-ref="taskInfo"></small></header>
    <div class="reserve-slider">
      <label for="jobs">${label('Paid work / Research')}</label><output for="jobs" data-ref="split"></output>
      <div class="reserve-rail">
        <span class="reserve-fixed"></span><span class="reserve-adjustable">
          <input type="range" min="0" max="100" step="1" id="jobs" aria-describedby="research-split-help">
        </span>
      </div>
      <small id="research-split-help" class="reserve-endpoints"><span>${hudText('Paid work', language)}</span><span>${label('Research')}</span></small>
    </div>
    <dl class="reserve-ledger"></dl><small class="reserve-fragment" hidden></small><small class="reserve-feedback" role="status"></small>`;
  container.append(panel);
  const readings = new Map();
  const ledger = panel.querySelector('dl');
  for (const [key, title] of [
    ['native', 'Native capacity'], ['jobs', 'Paid work'], ['research', 'Native research'],
    ['bonus', 'Research-only bonus'], ['rented', 'Rented research'], ['production', 'Construction'],
    ['maintenance', 'Upkeep supplied / required'], ['shortfall', 'Upkeep shortfall'],
  ]) {
    const name = document.createElement('dt');
    name.textContent = key === 'jobs' ? hudText(title, language) : label(title);
    const value = document.createElement('dd');
    value.dataset.reading = key;
    const cell = document.createElement('div');
    cell.append(name, value);
    ledger.append(cell);
    readings.set(key, value);
  }
  const slider = panel.querySelector('#jobs');
  const rail = panel.querySelector('.reserve-rail');
  const fixed = panel.querySelector('.reserve-fixed');
  const split = panel.querySelector('output');
  const fee = panel.querySelector('[data-ref=taskInfo]');
  const fragment = panel.querySelector('.reserve-fragment');
  fragment.textContent = label('Research fragment held for the next eligible topic.');
  const feedback = panel.querySelector('[role=status]');
  const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  const sum = values => Array.from(values.values()).reduce((a,b) => a + b, 0);
  let state, economy, allocation;
  let editing = false;

  function refresh() {
    fragment.hidden = !state.dispatch.fragment;
    const nativeResearchShare = editing ? slider.valueAsNumber : 100 - state.allocations.jobs;
    const jobs = 100 - nativeResearchShare;
    const plan = editing ? researchAllocation({...state, allocations:{jobs}}, economy) : allocation;
    const r = plan.reservations;
    // Upkeep and funded construction have first claim on native CPU. The remainder
    // and research-only bonus form the rail. Only the native segment is adjustable.
    const adjustable = r.jobs + r.nativeResearch;
    const total = adjustable + r.bonus;
    const fixedPercent = total ? 100 * r.bonus / total : 0;
    const paidPercent = total ? jobs * adjustable / total : 0;
    const researchPercent = total ? 100 - paidPercent : 0;
    rail.style.setProperty('--bonus-share', fixedPercent + '%');
    rail.style.setProperty('--research-share', researchPercent + '%');
    fixed.title = label('Research-only bonus') + ' · ' + cpu(r.bonus);
    if (!editing) {
      const thumb = adjustable ? nativeResearchShare : r.bonus ? 100 : 0;
      if (slider.valueAsNumber !== thumb) slider.value = thumb;
    }
    slider.disabled = state.status !== 'running' || adjustable === 0;
    slider.setAttribute('aria-valuemin', String(fixedPercent));
    slider.setAttribute('aria-valuemax', total ? '100' : '0');
    slider.setAttribute('aria-valuenow', String(researchPercent));
    const percent = n => format.number(Math.round(n * 10) / 10) + '%';
    const choices = percent(paidPercent) + ' ' + hudText('Paid work', language) + ' · ' + percent(researchPercent) + ' ' + label('Research');
    setText(split, choices);
    slider.setAttribute('aria-valuetext', choices + (r.bonus ? ' · ' + fixed.title : ''));
    const native = sum(plan.nativeByProject);
    const activeBonus = plan.budget - native;
    const values = {
      native: cpu(economy.nativeCpu), jobs: cpu(r.jobs + r.idleSales), research: cpu(native),
      bonus: cpu(activeBonus) + ' / ' + cpu(economy.burstCpu), rented: cpu(sum(plan.rentedByProject)),
      production: cpu(r.production), maintenance: cpu(r.maintenance) + ' / ' + cpu(r.maintenance + r.maintenanceShort),
      shortfall: cpu(r.maintenanceShort),
    };
    for (const [key, node] of readings) setText(node, values[key]);
    readings.get('shortfall').classList.toggle('reserve-short', r.maintenanceShort > 0);
    const rate = format.message('{pay} per CPU-day', {pay: format.money(economy.jobsPerCpuDay)});
    setText(fee, hudText(economy.jobName, language) + ' · ' + rate);
    fee.title = hudText(economy.jobDescription, language);
  }

  slider.addEventListener('input', () => { editing = true; refresh(); });
  function commit() {
    const jobs = 100 - slider.valueAsNumber;
    editing = false;
    try { onCommand({type:'allocate', jobs}); setText(feedback, ''); }
    catch (error) { setText(feedback, label(error.message)); }
    refresh();
  }
  slider.addEventListener('change', commit);
  fixed.addEventListener('click', () => {
    if (slider.disabled) return;
    slider.focus({preventScroll:true});
    slider.value = '0';
    commit();
  });
  for (const event of ['blur','pointercancel']) slider.addEventListener(event, () => {
    if (editing) { editing = false; refresh(); }
  });
  return (world, balance, projects) => {
    state = world;
    economy = balance;
    allocation = projects;
    refresh();
  };
}
