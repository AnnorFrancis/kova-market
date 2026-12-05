// GitHub Pages has no server, so this module stands in for the /api routes in server.mjs.
// Same endpoints, rules and messages. Orders, import requests and stock are saved in this
// browser's localStorage (in memory if storage is blocked), so each visitor sees only their own.
const DB_KEY = 'kova-market/demo-db';
const LISTS = ['catalog.json', 'makers.json', 'market.json', 'fashion.json'];
let catalog = null, memory = null;

const now = () => new Date().toISOString();
const fail = message => { throw new Error(message); };
const field = (x, n = 300) => String(x ?? '').trim().slice(0, n);
const required = (x, label) => field(x) || fail('Enter ' + label + '.');
const phone = x => /^(?:0|\+233|233)[235]\d{8}$/.test(String(x).replace(/[\s()-]/g, '')) || fail('Enter a valid Ghanaian phone number.');
const cash = x => Math.round(x * 100) / 100;
const money = x => { const v = Number(x); if (!Number.isFinite(v) || v < 0 || v > 10000000) fail('Check the quote amounts.'); return cash(v); };
const num = (x, max = 99) => Number.isInteger(+x) && +x >= 1 && +x <= max ? +x : fail('Check the quantity.');
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const sku = (id, opt) => id + '::' + opt;
const clone = x => JSON.parse(JSON.stringify(x));

async function loadCatalog() {
  catalog ||= (async () => {
    const get = async name => {
      const res = await fetch(new URL(name, import.meta.url));
      if (!res.ok) fail('The catalogue could not be loaded. Please try again.');
      return JSON.parse((await res.text()).replace(/^﻿/, ''));
    };
    const [settings, ...lists] = await Promise.all(['settings.json', ...LISTS].map(get));
    const unique = new Map(lists.flat().map(p => [p.id, p]));
    for (const p of unique.values()) p.options = p.options?.length ? p.options : ['Standard'];
    return { settings, unique };
  })();
  try { return await catalog; } catch (e) { catalog = null; throw e; }
}

function readDb() {
  let db = memory && clone(memory);
  try { const raw = localStorage.getItem(DB_KEY); if (raw) db = JSON.parse(raw); } catch {}
  db = db && typeof db === 'object' ? db : {};
  return { stock: db.stock || {}, records: db.records || {}, actions: db.actions || {} };
}
function writeDb(db) {
  try { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
  catch (e) { if (e?.name === 'QuotaExceededError' || e?.code === 22) fail('This browser has no room left to save that. Try a smaller photo.'); }
  memory = db;
}
function seed(db, unique) {
  for (const p of unique.values()) p.options.forEach((opt, i) => {
    const k = sku(p.id, opt);
    if (!Object.hasOwn(db.stock, k)) db.stock[k] = p.tags?.includes('Pre-owned') ? 1 : i > 0 && i === p.options.length - 1 && p.options.length >= 4 ? 0 : 4 + i % 5;
  });
}
const fetchRecord = (db, ref) => {
  const row = Object.hasOwn(db.records, ref) ? db.records[ref] : null;
  if (!row) fail('Reference could not be found.');
  return { ...clone(row.body), token: row.token };
};
const save = (db, r) => { const { token, ...body } = r; delete db.records[r.ref]; db.records[r.ref] = { token, body: clone(body) }; return r; };
const fresh = kind => ({ kind, ref: (kind === 'order' ? 'PH' : 'IM') + '-' + hex(4).toUpperCase(), token: hex(18), created: now(), history: [], notes: [], payments: [], quotes: [] });
const event = (r, status, message) => { r.status = status; r.history.push({ date: now(), status, message: field(message, 700) }); };
const customer = r => { const { notes, token, ...rest } = r; return rest; };

function createOrder(db, b, settings, unique) {
  required(b.name, 'your name'); phone(b.phone);
  const pickup = b.method === 'Pickup';
  if (!pickup && !(Object.hasOwn(settings.delivery, b.area) && field(b.address))) fail('Choose a delivery area and enter your address.');
  if (!['Mobile Money', 'Card'].includes(b.payment)) fail('Choose a demo payment method.');
  if (!Array.isArray(b.lines) || !b.lines.length || b.lines.length > 100) fail('Your bag is empty or too large.');
  const r = fresh('order');
  const lines = b.lines.map(l => {
    const p = unique.get(l?.id); if (!p || !p.options.includes(l.option)) fail('This option is unavailable.');
    const qty = num(l.qty), k = sku(p.id, l.option);
    if (!(db.stock[k] >= qty)) fail('Insufficient stock for ' + p.title + ' (' + l.option + ').');
    db.stock[k] -= qty;
    return { id: p.id, title: p.title, brand: p.brand, option: l.option, qty, price: p.price };
  });
  Object.assign(r, { name: field(b.name), phone: field(b.phone), lines, method: pickup ? 'Pickup' : 'Delivery', destination: pickup ? settings.pickup : field(b.area) + ', ' + field(b.address), fee: pickup ? 0 : settings.delivery[b.area] });
  r.total = cash(lines.reduce((n, l) => n + l.price * l.qty, r.fee)); r.payments.push({ amount: r.total, method: b.payment, date: now() });
  event(r, 'Awaiting packing', 'Demo payment received. The team will prepare your items.'); return save(db, r);
}
function createImport(db, b) {
  if (!field(b.title) && !field(b.url) && !b.photo) fail('Add a description, link or photo.');
  if (b.url && !/^https?:\/\//i.test(b.url)) fail('Use a link starting with https:// or http://.');
  if (b.photo && (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(b.photo) || b.photo.length > 2000000)) fail('Choose a smaller JPG, PNG or WebP photo.');
  required(b.name, 'your name'); phone(b.phone); required(b.destination, 'a destination');
  const r = fresh('import');
  Object.assign(r, Object.fromEntries(['name', 'phone', 'url', 'title', 'size', 'colour', 'alternatives', 'destination', 'budget', 'country', 'wanted'].map(k => [k, field(b[k], k === 'url' ? 1400 : 500)])), { qty: num(b.qty), photo: b.photo || null });
  event(r, 'Request received', 'Your request has reached the import desk.'); return save(db, r);
}
const importStages = ['Deposit received', 'Purchased', 'In transit', 'Arrived in Ghana', 'Ready for pickup', 'Completed'];
function mutate(db, r, b, staff) {
  const action = b.action; const q = r.quotes.at(-1);
  if (staff && action === 'note') { r.notes.push({ date: now(), message: required(b.message, 'a private note') }); return save(db, r); }
  if (['Completed', 'Cancelled', 'Unavailable'].includes(r.status)) fail('This record is closed.');
  if (staff && action === 'advance') {
    let next;
    if (r.kind === 'order') next = r.status === 'Awaiting packing' ? (r.method === 'Pickup' ? 'Ready for pickup' : 'Out for delivery') : 'Completed';
    else { const i = importStages.indexOf(r.status); if (r.status === 'Out for delivery') next = 'Completed'; else if (i < 0) fail('A deposit is needed first.'); else next = importStages[i + 1]; if (next === 'Ready for pickup' && b.delivery) next = 'Out for delivery'; }
    if (b.expected !== r.status) fail('The status changed. Refresh the record.');
    event(r, next, b.message || next); return save(db, r);
  }
  if (r.kind !== 'import') fail('Unsupported action.');
  const pre = ['Request received', 'Clarification needed', 'Reply received', 'Quote ready', 'Revision requested', 'Quote declined', 'Approved'].includes(r.status);
  if (staff && ['cancel', 'unavailable'].includes(action) && pre) event(r, action === 'cancel' ? 'Cancelled' : 'Unavailable', required(b.message, 'a customer-facing reason'));
  else if (staff && action === 'ask' && pre) event(r, 'Clarification needed', required(b.message, 'a question'));
  else if (!staff && action === 'reply' && r.status === 'Clarification needed') event(r, 'Reply received', required(b.message, 'your reply'));
  else if (staff && action === 'quote' && pre) {
    const currency = field(b.currency, 3).toUpperCase(); if (!/^[A-Z]{3}$/.test(currency)) fail('Enter a currency code.');
    const components = Object.fromEntries(['supplier', 'rate', 'shipping', 'duties', 'service', 'delivery', 'deposit'].map(k => [k, money(b[k])]));
    if (!components.rate || (currency === 'GHS' && components.rate !== 1)) fail('Check the conversion rate.');
    const total = cash(components.supplier * components.rate + components.shipping + components.duties + components.service + components.delivery);
    if (!total || components.deposit <= 0 || components.deposit > total) fail('Deposit must be positive and within the total.');
    const expires = new Date(b.expires); if (!Number.isFinite(+expires) || +expires <= Date.now()) fail('Choose a future expiry.');
    const version = (q?.version || 0) + 1;
    r.quotes.push({ ...components, total, currency, version, expires: expires.toISOString(), arrival: required(b.arrival, 'an arrival estimate'), terms: required(b.terms, 'the exact item and terms'), created: now() });
    event(r, 'Quote ready', 'Quote version ' + version + ' is ready for review.');
  } else if (!staff && ['approve', 'decline', 'revise', 'deposit'].includes(action)) {
    if (!q || Number(b.version) !== q.version || r.status !== (action === 'deposit' ? 'Approved' : 'Quote ready')) fail('This quote has changed. Review its latest version.');
    if (new Date(q.expires) <= new Date() && ['approve', 'deposit'].includes(action)) fail('This quote has expired. Ask for a revision.');
    if (action === 'deposit') { r.payments.push({ amount: q.deposit, date: now(), method: 'Demo Mobile Money', version: q.version }); event(r, 'Deposit received', 'Demo deposit recorded against quote ' + q.version + '.'); }
    else event(r, { approve: 'Approved', decline: 'Quote declined', revise: 'Revision requested' }[action], b.message || ('Customer response to quote ' + q.version));
  } else fail('This action is unavailable for the current status.');
  return save(db, r);
}

export async function localApi(url, data) {
  const u = new URL(url, location.origin), pathName = u.pathname, ref = u.searchParams.get('ref');
  const { settings, unique } = await loadCatalog();
  const db = readDb(); seed(db, unique);
  if (!data) {
    if (pathName === '/api/catalog') return clone({ products: [...unique.values()], stock: db.stock, settings });
    if (pathName === '/api/desk') return clone({ records: Object.values(db.records).reverse().map(x => x.body), stock: db.stock });
    if (pathName === '/api/record') { const r = fetchRecord(db, ref); if (r.token !== u.searchParams.get('key')) fail('Open the private tracking link from your receipt.'); return clone(customer(r)); }
    fail('Page not found.');
  }
  const b = clone(data), staff = pathName.startsWith('/api/desk');
  const key = field(b.key); if (!key || key.length < 12) fail('Reload the form and try again.');
  const scope = pathName + '/' + (ref || '') + '/' + key;
  if (Object.hasOwn(db.actions, scope)) return clone(db.actions[scope]);
  let result;
  if (pathName === '/api/orders' || pathName === '/api/imports') {
    const r = pathName.endsWith('orders') ? createOrder(db, b, settings, unique) : createImport(db, b); result = { ref: r.ref, token: r.token };
  } else if (['/api/desk/action', '/api/record/action'].includes(pathName)) {
    const r = fetchRecord(db, ref); if (!staff && r.token !== b.token) fail('Invalid tracking link.');
    mutate(db, r, b, staff); result = { ok: true };
  } else fail('Unknown endpoint.');
  db.actions[scope] = result; writeDb(db); return clone(result);
}
