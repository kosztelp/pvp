/** A telefon ne tudja felnagyítani az oldalt. Ha mégis nagyítva marad (kisegítő beállítás, elforgatás), a felületet visszaméretezzük a látható részre. */
export const zoom = { k: 1 }; // egy képernyő-egység ennyi elrendezési képpont: a karok ezzel osztják az ujj elmozdulását
export function noZoom() {
  for (const e of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(e, (v) => v.preventDefault(), { passive: false });
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false }); // két ujj: kar és gomb egyszerre, nem nagyítás
  const v = window.visualViewport; if (!v) return; const root = document.documentElement.style;
  const fix = () => {
    const on = v.scale > 1.02, k = (zoom.k = on ? 1 / v.scale : 1), w = root.setProperty.bind(root); document.documentElement.classList.toggle('zoomed', on); if (!on) return;
    w('--zk', k); w('--zx', `${v.offsetLeft}px`); w('--zy', `${v.offsetTop}px`); w('--zcx', `${v.offsetLeft + v.width / 2 - innerWidthLayout() / 2}px`); w('--zcy', `${v.offsetTop + v.height / 2 - document.documentElement.clientHeight / 2}px`);
  };
  const innerWidthLayout = () => document.documentElement.clientWidth; v.addEventListener('resize', fix); v.addEventListener('scroll', fix); fix();
}
