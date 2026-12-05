// GitHub Pages serves the site from a sub-folder, but the app is written for the site root.
// Routes inside the app stay root-relative ("/shop"); this module gives the router the path
// without the folder, and adds the folder to every link, image and form the app writes.
const BASE = "/kova-market";
globalThis.__kovaBase = BASE;
globalThis.__kovaRoute = () => {
  const full = location.pathname;
  const p = full === BASE || full.startsWith(BASE + '/') ? full.slice(BASE.length) || '/' : full;
  // Record links are /track?ref=… and /desk?ref=… here; the app expects /track/<ref> and /desk/<ref>.
  const ref = new URLSearchParams(location.search).get('ref');
  return (p === '/track' || p === '/desk') && ref ? p + '/' + encodeURIComponent(ref) : p;
};
const rootPath = new RegExp('\\b(href|src|action)="/(?!/|' + BASE.slice(1) + '/)', 'g');
const inner = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
Object.defineProperty(Element.prototype, 'innerHTML', {
  ...inner,
  set(value) { inner.set.call(this, typeof value === 'string' ? value.replace(rootPath, '$1="' + BASE + '/') : value); }
});
