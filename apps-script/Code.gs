/**
 * URLink - Google Apps Script backend.
 * Script properties required: SHEET_ID, SECRET
 * Deploy as Web app: Execute as "Me", access "Anyone".
 */
var COLS = ['code', 'url', 'title', 'clicks', 'created', 'expires', 'tags', 'password', 'status', 'folder', 'favorite', 'pinned', 'clickLimit', 'deletedAt', 'passwordHash', 'updated'];
var EV = ['time', 'code', 'device', 'referrer'];
var IX = {};
COLS.forEach(function (c, i) { IX[c] = i; });

function prop_(k) {
  return PropertiesService.getScriptProperties().getProperty(k);
}

function sheet_(name, cols) {
  var ss = SpreadsheetApp.openById(prop_('SHEET_ID'));
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold');
    var rows = sh.getMaxRows() - 1;
    if (rows > 0) sh.getRange(2, 1, rows, cols.length).setNumberFormat('@');
    sh.setFrozenRows(1);
  }
  return sh;
}

function setup() {
  sheet_('links', COLS);
  sheet_('events', EV);
  return 'ok';
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function iso_(v) {
  if (v instanceof Date) return v.toISOString();
  return v ? String(v) : '';
}

function bool_(v) {
  return v === true || String(v).toLowerCase() === 'true';
}

function toLink_(r) {
  return {
    code: String(r[IX.code]),
    url: String(r[IX.url]),
    title: String(r[IX.title] || ''),
    clicks: Number(r[IX.clicks]) || 0,
    created: iso_(r[IX.created]),
    expires: iso_(r[IX.expires]) || null,
    tags: r[IX.tags] ? String(r[IX.tags]).split(',').filter(Boolean) : [],
    password: !!r[IX.passwordHash],
    status: String(r[IX.status] || 'active'),
    folder: String(r[IX.folder] || ''),
    favorite: bool_(r[IX.favorite]),
    pinned: bool_(r[IX.pinned]),
    clickLimit: Number(r[IX.clickLimit]) || 0,
    deletedAt: iso_(r[IX.deletedAt]) || null,
    updated: iso_(r[IX.updated])
  };
}

function toRow_(l, hash, clicks) {
  return [
    l.code, l.url, l.title || '', clicks, l.created || new Date().toISOString(), l.expires || '',
    (l.tags || []).join(','), hash ? 'true' : 'false', l.status || 'active', l.folder || '',
    l.favorite ? 'true' : 'false', l.pinned ? 'true' : 'false', l.clickLimit || 0,
    l.deletedAt || '', hash || '', new Date().toISOString()
  ];
}

function allLinks_() {
  var sh = sheet_('links', COLS);
  var last = sh.getLastRow();
  if (last < 2) return [];
  var rows = sh.getRange(2, 1, last - 1, COLS.length).getValues();
  return rows.filter(function (r) { return r[0] !== ''; }).map(toLink_);
}

function findRow_(sh, code) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var vals = sh.getRange(2, 1, last - 1, 1).getValues();
  var want = String(code).toLowerCase();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0]).toLowerCase() === want) return i + 2;
  }
  return 0;
}

function doSync_(ops) {
  var sh = sheet_('links', COLS);
  var errors = [];
  (ops || []).forEach(function (op) {
    try {
      var code = String(op.code || (op.link && op.link.code) || '');
      if (!code) return;
      var row = findRow_(sh, code);
      if (op.type === 'delete') {
        if (row) sh.deleteRow(row);
        return;
      }
      var l = op.link;
      if (!l || !l.url) return;
      if (op.type === 'create') {
        if (row) { errors.push({ code: code, error: 'exists' }); return; }
        sh.appendRow(toRow_(l, l.passwordHash || '', 0));
        return;
      }
      if (!row) {
        sh.appendRow(toRow_(l, l.passwordHash || '', 0));
        return;
      }
      var cur = sh.getRange(row, 1, 1, COLS.length).getValues()[0];
      var hash = l.clearPassword ? '' : (l.passwordHash || String(cur[IX.passwordHash] || ''));
      sh.getRange(row, 1, 1, COLS.length).setValues([toRow_(l, hash, Number(cur[IX.clicks]) || 0)]);
    } catch (err) {
      errors.push({ code: String(op.code || ''), error: String(err) });
    }
  });
  return { ok: true, links: allLinks_(), errors: errors };
}

function doVisit_(b) {
  var sh = sheet_('links', COLS);
  var row = findRow_(sh, String(b.code || ''));
  if (!row) return { ok: true, state: 'missing' };
  var r = sh.getRange(row, 1, 1, COLS.length).getValues()[0];
  var l = toLink_(r);
  if (l.deletedAt) return { ok: true, state: 'missing' };
  if (l.status !== 'active') return { ok: true, state: 'disabled' };
  if (l.expires && new Date(l.expires).getTime() < Date.now()) return { ok: true, state: 'expired' };
  if (l.clickLimit > 0 && l.clicks >= l.clickLimit) return { ok: true, state: 'limit' };
  var hash = String(r[IX.passwordHash] || '');
  if (hash) {
    if (!b.pwHash) return { ok: true, state: 'password' };
    if (b.pwHash !== hash) return { ok: true, state: 'wrong' };
  }
  if (b.count !== false) {
    sh.getRange(row, IX.clicks + 1).setValue(l.clicks + 1);
    sheet_('events', EV).appendRow([new Date().toISOString(), l.code, String(b.device || 'other'), String(b.referrer || 'direct')]);
  }
  return { ok: true, state: 'ok', url: l.url };
}

function doEvents_(limit) {
  var sh = sheet_('events', EV);
  var last = sh.getLastRow();
  if (last < 2) return [];
  var n = Math.min(last - 1, limit || 3000);
  var vals = sh.getRange(last - n + 1, 1, n, EV.length).getValues();
  return vals.map(function (r) {
    return { time: iso_(r[0]), code: String(r[1]), device: String(r[2]), referrer: String(r[3]) };
  });
}

function doGet() {
  return out_({ ok: true, service: 'urlink' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    var body = JSON.parse(e.postData.contents);
    var secret = prop_('SECRET');
    if (!secret || body.secret !== secret) return out_({ ok: false, error: 'unauthorized' });
    lock.waitLock(20000);
    locked = true;
    switch (body.action) {
      case 'ping':
        return out_({ ok: true, links: allLinks_().length });
      case 'list':
        return out_({ ok: true, links: allLinks_() });
      case 'sync':
        return out_(doSync_(body.ops));
      case 'visit':
        return out_(doVisit_(body));
      case 'events':
        return out_({ ok: true, events: doEvents_(Number(body.limit) || 3000) });
      default:
        return out_({ ok: false, error: 'unknown_action' });
    }
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    if (locked) {
      try { lock.releaseLock(); } catch (x) {}
    }
  }
}
