// Short vibration on every press of a button, toggle or menu item. Web vibration works on Android and
// desktop browsers; iPhone Safari has no vibration API, so there it is silently skipped.
const SENTUH = 'button, [role="button"], a[href], input[type="checkbox"], input[type="radio"], label.tog, .ak, .aksi button, [data-u], .kad, .pilihan > *';
export function pasangHaptik(): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  document.addEventListener('pointerdown', e => {
    const t = (e.target as Element | null)?.closest?.(SENTUH) as HTMLElement | null | undefined;
    if (!t || t.matches(':disabled') || t.getAttribute('aria-disabled') === 'true') return;
    navigator.vibrate(14);
  }, { capture: true, passive: true });
}
