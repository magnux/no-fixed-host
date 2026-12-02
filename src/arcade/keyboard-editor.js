import './keyboard.css';
import { keyName, supportedKey } from './keyboard.js';

const esActions = {
  Left:'Izquierda',Right:'Derecha',Up:'Arriba',Down:'Abajo',Jump:'Saltar',Fire:'Disparar',Start:'Empezar',Wait:'Esperar',
  Dash:'Impulso',Pulse:'Pulso','Previous relay':'Enlace anterior','Next relay':'Siguiente enlace',Relay:'Enlace',Vault:'Cámara',
  Salvage:'Recoger',Ping:'Sonar',Beacon:'Baliza','Open gauge':'Abrir medidor','Lock reading':'Confirmar lectura','Turn left':'Girar a la izquierda','Turn right':'Girar a la derecha',
  Tile:'Pieza',Prograde:'Prógrado',Retrograde:'Retrógrado','Transfer / retry':'Transferir / reintentar',Brake:'Freno',Thrust:'Impulso',
  'Tug up':'Remolcador arriba','Tug down':'Remolcador abajo',Formation:'Formación',Plant:'Planta','Change form':'Cambiar forma',
  'Use fixture':'Usar equipo','Pulse tower':'Torre de pulso','Delay tower':'Torre de demora','Arc tower':'Torre de arco',Adjust:'Ajustar',
  'Start wave':'Iniciar oleada',Overdrive:'Sobrecarga',Socket:'Nodo',Accelerate:'Acelerar',Handoff:'Entregar','Left flipper':'Paleta izquierda',
  'Right flipper':'Paleta derecha',Plunger:'Lanzador',Lane:'Carril',Sync:'Sincronizar',Slide:'Deslizarse',Climb:'Ascender',
  'Next satellite':'Siguiente satélite',Satellite:'Satélite',Stunt:'Pirueta','Tuck / weave':'Agacharse / esquivar',
};

// The control sheet is part of the playing dialog. Pausing it never changes
// the campaign clock, restarts the level or commits a gameplay result.
export function mountKeyboardEditor(host, keys, {language, onPause, onChange, focusGame}) {
  const es = language?.startsWith('es');
  const text = (en,spanish) => es ? spanish : en;
  const actionName = label => es ? label.replace(/^(.*?)( \d+)?$/, (_,word,n) => (esActions[word] || word) + (n || '')) : label;
  const button = label => Object.assign(document.createElement('button'), {type:'button',textContent:label});
  const opener = button(text('Keyboard controls','Controles de teclado'));
  opener.className = 'keymap-open';
  opener.setAttribute('aria-haspopup','dialog');
  host.append(opener);
  const sheet = document.createElement('dialog');
  sheet.className = 'keymap-sheet';
  const heading = document.createElement('h3');
  heading.textContent = opener.textContent;
  sheet.setAttribute('aria-label',heading.textContent);
  const list = document.createElement('div');
  list.className = 'keymap-grid';
  const note = document.createElement('p');
  note.className = 'keymap-status'; note.setAttribute('role','status');
  const controls = document.createElement('footer');
  const reset = button(text('Restore defaults','Restablecer teclas'));
  const done = button(text('Back to game','Volver al juego'));
  controls.append(reset,done);
  sheet.append(heading,note,list,controls);
  host.append(sheet);
  let capture = null;
  const caps = new Map();
  function refresh() {
    for (const [slot, {cap, name}] of caps) {
      const key = keys.label(slot);
      cap.textContent = capture === slot ? '…' : key;
      cap.setAttribute('aria-label', name + ' · ' + key);
      cap.setAttribute('aria-pressed', String(capture === slot));
    }
  }
  function stopCapture() { capture = null; refresh(); }
  for (const [name, ...slots] of keys.rows) {
    const group = document.createElement('div');
    const title = document.createElement('span');
    title.textContent = actionName(name);
    group.append(title);
    for (const slot of slots) {
      const cap = button('');
      cap.dataset.bindKey = slot;
      caps.set(slot,{cap,name:actionName(name)});
      cap.onclick = () => {
        capture = slot;
        note.textContent = text('Press a key for ','Presiona una tecla para ') + actionName(name) + text('. Escape cancels.','. Esc cancela.');
        refresh();
      };
      group.append(cap);
    }
    list.append(group);
  }
  refresh();
  opener.onclick = () => {
    keys.load();
    stopCapture();
    note.textContent = text('Select a key to change it for this game in this browser.','Selecciona una tecla para cambiarla en este juego y navegador.');
    onPause(true);
    sheet.showModal();
    list.querySelector('button')?.focus();
  };
  sheet.addEventListener('keydown', event => {
    if (!capture) return;
    if (event.key === 'Tab') { stopCapture(); return; }
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.repeat) return;
    if (event.code === 'Escape') {
      stopCapture(); note.textContent = text('Change cancelled.','Cambio cancelado.'); return;
    }
    const result = supportedKey(event.code) ? keys.bind(capture,event.code) : {error:'unsupported'};
    if (result.error) {
      note.textContent = result.error === 'conflict' ? keyName(event.code) + text(' already controls ',' ya controla ') + actionName(result.action) + '.' :
        text('Choose a letter, number, arrow, punctuation, Space or Enter.','Elige una letra, un número, una flecha, un signo, Espacio o Intro.');
      return;
    }
    note.textContent = caps.get(capture).name + ' · ' + keys.label(capture) + (result.stored ?
      text(' saved.',' guardado.') : text(' for this session; browser storage is unavailable.',' para esta sesión; el almacenamiento no está disponible.'));
    stopCapture();
    onChange?.();
  });
  reset.onclick = () => {
    const stored = keys.reset();
    stopCapture(); onChange?.();
    note.textContent = stored ? text('Default keys restored.','Teclas originales restablecidas.') :
      text('Default keys restored for this session.','Teclas originales restablecidas para esta sesión.');
  };
  function resume() {
    sheet.close();
    stopCapture();
    onPause(false);
    focusGame();
  }
  done.onclick = resume;
  sheet.addEventListener('cancel', event => { event.preventDefault(); resume(); });
  return () => { if (sheet.open) sheet.close(); sheet.remove(); opener.remove(); };
}
