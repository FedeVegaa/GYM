export function createSheetGesture(onClose) {
  let startY = 0;
  let activePointer = null;

  function start(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    startY = event.clientY;
    activePointer = event.pointerId;
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch (error) { activePointer = null; }
  }

  function move(event) {
    if (event.pointerId !== activePointer) return;
    const distance = Math.max(0, event.clientY - startY);
    const sheet = event.currentTarget.closest('dialog');
    sheet?.classList.add('sheet-dragging');
    sheet?.style.setProperty('--sheet-drag-y', `${distance}px`);
  }

  function end(event) {
    if (event.pointerId !== activePointer) return;
    const sheet = event.currentTarget.closest('dialog');
    const distance = Math.max(0, event.clientY - startY);
    sheet?.style.removeProperty('--sheet-drag-y');
    sheet?.classList.remove('sheet-dragging');
    activePointer = null;
    if (distance >= 100) onClose();
  }

  function cancel(event) {
    const sheet = event.currentTarget.closest('dialog');
    sheet?.style.removeProperty('--sheet-drag-y');
    sheet?.classList.remove('sheet-dragging');
    activePointer = null;
  }

  return { start, move, end, cancel };
}
