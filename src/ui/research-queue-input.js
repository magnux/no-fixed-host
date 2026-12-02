import { navigateDirectory } from './directory-keys.js';

// Pointer capture keeps a mouse or finger attached to the original row while
// the list scrolls. A move is committed only on release inside the directory.
export function mountQueueInput(directory, move) {
  const rows = () => [...directory.querySelectorAll('[data-project-row]:not([hidden])')];
  let drag = null;
  let frame = null;
  let marker = null;
  let picked = null;
  function pick(row) {
    if (picked) picked.querySelector('[data-reorder]').setAttribute('aria-pressed', 'false');
    picked = row;
    if (picked) picked.querySelector('[data-reorder]').setAttribute('aria-pressed', 'true');
  }
  let discardClick = false;

  function clearMarker() {
    if (marker) delete marker.dataset.drop;
    marker = null;
  }
  function markTarget() {
    clearMarker();
    const box = directory.getBoundingClientRect();
    const {x, y} = drag;
    if (x < box.left || x > box.right || y < box.top || y > box.bottom) return;
    const peers = rows().filter(row => row !== drag.row);
    const before = peers.find(row => {
      const area = row.getBoundingClientRect();
      return y < area.top + area.height / 2;
    });
    marker = before ?? peers.at(-1);
    if (marker) marker.dataset.drop = before ? 'before' : 'after';
  }
  function scrollAtEdge() {
    frame = null;
    if (!drag?.moving || !directory.isConnected) return;
    const {top, bottom, left, right} = directory.getBoundingClientRect();
    if (drag.x < left || drag.x > right || drag.y < top || drag.y > bottom) return;
    const edge = Math.min(32, directory.clientHeight / 4);
    const step = Math.max(0, drag.y - bottom + edge) - Math.max(0, top + edge - drag.y);
    const previous = directory.scrollTop;
    directory.scrollTop += Math.sign(step) * Math.ceil(Math.abs(step) / 3);
    markTarget();
    if (directory.scrollTop !== previous) frame = requestAnimationFrame(scrollAtEdge);
  }
  function finish(commit) {
    if (!drag) return;
    const {id, row, pointer, moving} = drag;
    const drop = commit && moving && marker && !row.hidden;
    const before = drop && marker.dataset.drop === 'before' ? marker.dataset.projectRow : null;
    drag = null;
    clearMarker();
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    delete row.dataset.dragging;
    if (directory.hasPointerCapture(pointer)) directory.releasePointerCapture(pointer);
    if (drop) move(id, before);
    discardClick = moving;
  }

  directory.addEventListener('pointerdown', event => {
    discardClick = false;
    const row = event.target.closest('[data-project-row]');
    if (!row || !event.isPrimary || event.button !== 0 || row.querySelector('[data-reorder]').disabled) return;
    if (event.pointerType !== 'mouse' && !event.target.closest('[data-reorder]')) return;
    drag = {row, id:row.dataset.projectRow, pointer:event.pointerId, start:event.clientY, moving:false};
  });
  directory.addEventListener('pointermove', event => {
    if (!drag || drag.pointer !== event.pointerId) return;
    if (!drag.moving && Math.abs(event.clientY - drag.start) < 4) return;
    if (picked) pick(null);
    drag.moving = true;
    drag.x = event.clientX;
    drag.y = event.clientY;
    drag.row.dataset.dragging = '';
    if (!directory.hasPointerCapture(event.pointerId)) directory.setPointerCapture(event.pointerId);
    markTarget();
    if (frame === null) frame = requestAnimationFrame(scrollAtEdge);
  });
  directory.addEventListener('pointerup', event => {
    if (drag?.pointer !== event.pointerId) return;
    if (drag.moving) {
      drag.x = event.clientX;
      drag.y = event.clientY;
      markTarget();
    }
    finish(true);
  });
  directory.addEventListener('pointerleave', () => { if (!drag?.moving) finish(false); });
  directory.addEventListener('pointercancel', () => finish(false));
  directory.addEventListener('lostpointercapture', event => {
    // Implicit touch capture initially belongs to the handle; its release is
    // also reported here as a bubbling event when we capture the directory.
    if (event.target === directory) finish(false);
  });
  directory.addEventListener('click', event => {
    if (discardClick) {
      discardClick = false;
      event.stopImmediatePropagation();
      return;
    }
    const row = event.target.closest('[data-project-row]');
    if (!row || row.querySelector('[data-reorder]').disabled) return;
    if (picked?.hidden) pick(null);
    if (picked) {
      const source = picked;
      pick(null);
      if (source !== row) {
        const list = rows();
        const target = list.indexOf(row);
        const before = list[target + Number(target > list.indexOf(source))]?.dataset.projectRow ?? null;
        move(source.dataset.projectRow, before);
      }
      event.stopPropagation();
    } else if (event.target.closest('[data-reorder]')) pick(row);
  }, true);
  directory.addEventListener('keydown', event => {
    if (event.key === 'Escape') { finish(false); pick(null); return; }
    const row = event.target.closest('[data-project-row]');
    if (!row) return;
    const reorder = event.target.closest('[data-reorder]') || event.altKey;
    if (!reorder) {
      navigateDirectory(event, directory, '[data-tech-id]');
      return;
    }
    if (!['ArrowUp','ArrowDown','Home','End'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const list = rows();
    const index = list.indexOf(row);
    const target = {Home:0, End:list.length - 1, ArrowUp:index - 1, ArrowDown:index + 1}[event.key];
    if (target < 0 || target >= list.length || target === index) return;
    const before = list[target + Number(target > index)]?.dataset.projectRow ?? null;
    pick(null);
    move(row.dataset.projectRow, before);
    row.scrollIntoView({block:'nearest'});
  });
}
