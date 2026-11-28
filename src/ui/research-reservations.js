import { researchAllocation, researchResizeLimit } from '../game/engine.js';
import { taskCpuLimit, taskReservations } from '../game/research-tasks.js';
import { dossierFormat } from './dossier-translations.js';
import { hudReading, hudText } from './hud-translations.js';
import { icon } from './icons.js';

export function paintSlider(slider) {
  const percent = Number(slider.max) > 0 ? slider.valueAsNumber * 100 / Number(slider.max) : 0;
  slider.style.setProperty('--position', percent + '%');
}

export function mountReservedCompute(container, language, onCommand) {
  const format = dossierFormat(language);
  const label = key => hudText(key, language);
  const cpuText = n => format.number(Math.round(n * 100) / 100) + ' CPU';
  const panel = document.createElement('section');
  panel.className = 'reserved-compute';
  panel.setAttribute('aria-labelledby', 'reserved-compute-title');
  panel.innerHTML = `<header>
    <h3 id="reserved-compute-title">${icon('cpu')}${label('Reserved compute')}</h3>
    <span class="compute-reading">${label('Active compute')} <strong data-ref="total"></strong></span>
    <span class="compute-reading" title="${label('Pool covers upkeep and construction. Spare cycles earn cash.')}">${label('Shared pool')} <strong data-ref="shared"></strong></span>
  </header>
  <div class="reserve-controls">
    <div class="reserve-slider">
      <label for="jobs">${label('Paid work')}</label><output for="jobs" data-ref="jobsValue"></output>
      <input type="range" min="0" max="100" step="1" id="jobs" data-ref="jobs">
    </div>
    <div class="reserve-slider">
      <label for="research">${label('Research total')}</label><output for="research" data-ref="researchValue"></output>
      <input type="range" min="0" max="0" step="0.01" id="research" data-ref="research" title="${label('Resize the CPU assigned to your current research projects proportionally')}">
    </div>
    <label class="reserve-count" title="${label('These counts stay fixed when hosts join. The Paid work slider switches jobs back to a percentage. Unassigned CPU also enters the pool.')}">
      <span>${label('Paid work (CPU)')}</span><input type="number" min="0" step="0.01" inputmode="decimal" data-task="jobs">
    </label>
    <label class="reserve-count"><span>${label('Upkeep and construction')}</span><input type="number" min="0" step="0.01" inputmode="decimal" data-task="pool" aria-label="${label('Reserve for upkeep and construction (CPU)')}"></label>
  </div>
  <div class="reserve-readings"><span data-field="taskInfo" data-ref="taskInfo"></span><span data-ref="tiers"></span></div>
  <p class="reserve-feedback" role="status" data-ref="feedback"></p>`;
  container.append(panel);
  const fields = Object.fromEntries([...panel.querySelectorAll('[data-ref]')].map(element => [element.dataset.ref, element]));
  const counts = [...panel.querySelectorAll('[data-task]')];
  const setText = (element, value) => { if (element.textContent !== value) element.textContent = value; };
  let state, economy, allocation;
  let editing = null;

  function readouts(reservations, jobsPercent, researchCpu, limit) {
    fields.research.max = limit;
    if (fields.research.valueAsNumber !== researchCpu) fields.research.value = researchCpu;
    if (fields.jobs.valueAsNumber !== jobsPercent) fields.jobs.value = jobsPercent;
    paintSlider(fields.jobs);
    paintSlider(fields.research);
    const jobs = hudReading(String(Math.round(jobsPercent * 100) / 100) + '%') + ' · ' + cpuText(reservations.jobs);
    const research = cpuText(researchCpu);
    fields.jobs.setAttribute('aria-valuetext', jobs);
    fields.research.setAttribute('aria-valuetext', research);
    setText(fields.jobsValue, jobs);
    setText(fields.researchValue, research);
    setText(fields.shared, cpuText(Math.max(0, economy.activeCpu - reservations.jobs - researchCpu)));
  }

  function refresh() {
    const reservations = taskReservations(state, economy);
    const limit = researchResizeLimit(state, economy);
    const saleable = economy.nativeCpu ?? economy.activeCpu;
    const share = state.allocations.jobsCpu === undefined ? state.allocations.jobs :
      saleable ? 100 * reservations.jobs / saleable : 0;
    if (!editing) readouts(reservations, share, allocation.budget, limit);
    fields.research.disabled = state.status !== 'running' || !limit;
    fields.jobs.disabled = state.status !== 'running';
    setText(fields.total, cpuText(economy.activeCpu));
    for (const control of counts) {
      const task = control.dataset.task;
      control.max = taskCpuLimit(state, task, economy, allocation);
      control.disabled = state.status !== 'running';
      if (document.activeElement !== control) control.value = state.allocations[task + 'Cpu'] ?? reservations[task];
    }
    const pay = format.message('{pay} per CPU-day', {pay: format.money(economy.jobsPerCpuDay)});
    setText(fields.taskInfo, label(economy.jobName) + ' · ' + pay);
    fields.taskInfo.title = label(economy.jobDescription);
    fields.tiers.title = label('Eligible CPU by safety tier');
    setText(fields.tiers, allocation.tiers.map((value, tier) => 'T' + tier + ' ' + format.number(value)).join(' / '));
    fields.tiers.setAttribute('aria-label', fields.tiers.title + ' · ' + fields.tiers.textContent);
  }

  function submit(order, control) {
    try {
      onCommand(order);
      setText(fields.feedback, '');
    } catch (error) {
      setText(fields.feedback, language === 'en' ? error.message :
        format.message('Choose an amount between 0 and {max} CPU in steps of {step}.',
          {max: format.number(Number(control.max)), step: format.number(Number(control.step))}));
    }
    refresh();
  }

  for (const control of counts) {
    control.addEventListener('change', () => submit({type: 'assign-task', task: control.dataset.task, cpu: control.valueAsNumber}, control));
    control.addEventListener('blur', () => queueMicrotask(refresh));
  }
  for (const control of [fields.jobs, fields.research]) {
    control.addEventListener('input', () => {
      editing = control;
      const resizing = control === fields.research;
      const preview = resizing ? state : {...state, allocations: { jobs: control.valueAsNumber, poolCpu: state.allocations.poolCpu }};
      const reservations = taskReservations(preview, economy);
      const actual = resizing ? control.valueAsNumber : researchAllocation(preview, economy).budget;
      readouts(reservations, fields.jobs.valueAsNumber, actual, researchResizeLimit(preview, economy));
    });
    control.addEventListener('change', () => {
      editing = null;
      const order = control === fields.jobs ? {type: 'allocate', jobs: control.valueAsNumber} :
        {type: 'resize-research', cpu: Math.min(control.valueAsNumber, researchResizeLimit(state, economy))};
      submit(order, control);
    });
    for (const event of ['blur', 'pointercancel']) control.addEventListener(event, () => {
      if (editing === control) { editing = null; refresh(); }
    });
  }
  return (nextState, balance, projects) => {
    state = nextState;
    economy = balance;
    allocation = projects;
    refresh();
  };
}
