/**
 * Layout diagnostics for real devices. Visit the site with `?debug` to show a
 * panel with the page height, where the footer ends, and every element that
 * extends below it — so layout bugs we can't reproduce in emulators can be
 * read straight off a phone screenshot. Has no effect without `?debug`.
 */
export function initDebugPanel(): void {
  if (!new URLSearchParams(location.search).has('debug')) return;

  const panel = document.createElement('pre');
  panel.style.cssText =
    'position:fixed;left:8px;right:8px;bottom:8px;z-index:9999;margin:0;padding:10px;max-height:45vh;overflow:auto;' +
    'background:rgba(0,0,0,.88);color:#7CFC9A;font:11px/1.4 ui-monospace,monospace;border-radius:8px;white-space:pre-wrap;';
  document.body.appendChild(panel);

  const render = () => {
    const root = document.documentElement;
    const footer = document.querySelector('.footer');
    const footerBottom = footer ? Math.round(footer.getBoundingClientRect().bottom + scrollY) : -1;
    const below = [...document.querySelectorAll('body *')]
      .filter((el) => el !== panel)
      .map((el) => {
        const r = el.getBoundingClientRect();
        const cls = typeof el.className === 'string' ? el.className : el.getAttribute('class') ?? '';
        return { name: `${el.tagName.toLowerCase()}${cls ? '.' + cls.split(' ').join('.') : ''}`, bottom: Math.round(r.bottom + scrollY), right: Math.round(r.right + scrollX) };
      })
      .filter((e) => e.bottom > footerBottom + 1 || e.right > innerWidth + 1)
      .sort((a, b) => b.bottom - a.bottom)
      .slice(0, 8);
    const vv = window.visualViewport;
    panel.textContent = [
      `UA: ${navigator.userAgent}`,
      `viewport ${innerWidth}×${innerHeight}  visual ${vv ? `${Math.round(vv.width)}×${Math.round(vv.height)} scale ${vv.scale.toFixed(2)}` : 'n/a'}  dpr ${devicePixelRatio}`,
      `page height ${root.scrollHeight}  width ${root.scrollWidth}  scrollY ${Math.round(scrollY)}`,
      `footer bottom ${footerBottom}  → extra below footer: ${root.scrollHeight - footerBottom}px`,
      `root font ${getComputedStyle(root).fontSize}  text-size-adjust ${getComputedStyle(root).getPropertyValue('-webkit-text-size-adjust') || 'n/a'}`,
      `hero height ${Math.round(document.querySelector('.hero')?.getBoundingClientRect().height ?? 0)}`,
      below.length ? 'Elements below footer / wider than screen:' : 'Nothing extends below the footer or past the screen edge.',
      ...below.map((e) => `  ${e.name}  bottom ${e.bottom}  right ${e.right}`),
    ].join('\n');
  };

  render();
  addEventListener('scroll', render, { passive: true });
  addEventListener('resize', render);
  window.visualViewport?.addEventListener('resize', render);
}
