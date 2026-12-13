(function () {
/*CORE*/
const SLABS = [
  { min: 1,   max: 38,  count: 1 },
  { min: 39,  max: 97,  count: 2 },
  { min: 98,  max: 156, count: 3 },
  { min: 157, max: 215, count: 4 },
  { min: 216, max: 274, count: 5 },
  { min: 275, max: 373, count: 6 },
  { min: 374, max: 472, count: 7 },
  { min: 473, max: 571, count: 8 },
  { min: 572, max: 670, count: 9 },
  { min: 671, max: 769, count: 10 }
];

const METHOD = {
  'STUD': 'melting',
  'PENDANT': 'melting',
  'RING': 'melting',
  'MIX ORNAMENTS': 'melting',
  'CHAIN PENDANT': 'scrapping',
  'BANGLE': 'scrapping',
  'BRACELET': 'scrapping',
  'NECKLACE': 'scrapping'
};

const CATEGORY = {
  'STUD': 'Studs',
  'BRACELET': 'Bracelet',
  'CHAIN PENDANT': 'Chain Pendant',
  'NECKLACE': 'Necklace',
  'RING': 'rings',
  'BANGLE': 'Bangles',
  'PENDANT': 'Pendant',
  'MIX ORNAMENTS': 'Mix Ornaments'
};

function canonProduct(raw) {
  const u = String(raw).toUpperCase().replace(/\s+/g, ' ').trim();
  if (/^STUD/.test(u)) return 'STUD';
  if (/^MIX ORNAMENT/.test(u)) return 'MIX ORNAMENTS';
  if (/^CHAIN PENDANT/.test(u)) return 'CHAIN PENDANT';
  if (/^PENDANT/.test(u)) return 'PENDANT';
  if (/^BANGLE/.test(u)) return 'BANGLE';
  if (/^BRACELET/.test(u)) return 'BRACELET';
  if (/^NECKLACE/.test(u)) return 'NECKLACE';
  if (/^RING/.test(u)) return 'RING';
  return u;
}

function sampleCount(n) {
  if (n < 1) return 0;
  const slab = SLABS.find(s => n >= s.min && n <= s.max);
  if (slab) return slab.count;
  return n > 769 ? 10 : 0;
}

const r3 = x => Math.round(x * 1000) / 1000;
// value as shown on screen (3 decimals); totals add these so they match the rows
const pw = x => Number(Number(x).toFixed(3));

// Random sample weights, 2 decimals. Change these bounds (in hundredths) if needed.
const MELT_RANGE = { min: 111, max: 199 };  // 1.11 to 1.99 g
const SCRAP_RANGE = { min: 32, max: 99 };   // 0.32 to 0.99 g

function randomWeight(type) {
  const r = type === 'melt' ? MELT_RANGE : SCRAP_RANGE;
  return (r.min + Math.floor(Math.random() * (r.max - r.min + 1))) / 100;
}

function sampleWeightOf(weights, id) {
  return weights[id] === undefined ? 0 : Number(weights[id]) || 0;
}

function parseSheet(aoa) {
  const warnings = [];
  const items = [];
  const hdr = aoa.findIndex((row, i) =>
    i < 10 && row.some(c => /product|category/i.test(String(c))) && row.some(c => /code|tag/i.test(String(c))));
  let cols = { gc: 0, design: 1, product: 2, code: 3, weight: 4 };
  let start = 0;
  if (hdr >= 0) {
    const h = aoa[hdr].map(c => String(c).trim());
    const find = re => h.findIndex(c => re.test(c));
    const pick = (re, fallback) => { const i = find(re); return i >= 0 ? i : fallback; };
    cols = {
      gc: pick(/^gc$/i, 0),
      design: pick(/design/i, 1),
      product: pick(/^product/i, pick(/categ/i, 2)),
      code: pick(/code|tag/i, 3),
      weight: pick(/weight/i, 4)
    };
    start = hdr + 1;
  }
  for (let i = start; i < aoa.length; i++) {
    const r = aoa[i];
    if (!r) continue;
    const raw = String(r[cols.product] ?? '').trim();
    const code = String(r[cols.code] ?? '').trim();
    const wv = r[cols.weight];
    const wt = typeof wv === 'number' ? wv : parseFloat(String(wv ?? '').replace(/,/g, ''));
    if (!raw && !code) continue;
    if (/^total/i.test(raw)) continue;
    if (!raw || !code || !Number.isFinite(wt)) {
      warnings.push(`Row ${i + 1} skipped (missing product, code or weight)`);
      continue;
    }
    items.push({
      gc: r[cols.gc] ?? '',
      design: r[cols.design] ?? '',
      label: raw.toUpperCase().replace(/\s+/g, ' '),
      canon: canonProduct(raw),
      code,
      weight: wt
    });
  }
  return { items, warnings };
}

function buildModel(items, overrides, weights) {
  const groups = [];
  const byCanon = new Map();
  items.forEach(it => {
    let g = byCanon.get(it.canon);
    if (!g) {
      g = { canon: it.canon, label: it.label, method: null, items: [], samples: [], sampleWeight: 0, bill: 0, qty: 0 };
      byCanon.set(it.canon, g);
      groups.push(g);
    }
    g.items.push({ gc: it.gc, design: it.design, code: it.code, weight: it.weight, sampleId: null });
  });
  groups.forEach(g => {
    const ov = overrides[g.canon];
    g.method = ov === undefined ? (METHOD[g.canon] || null) : (ov === 'none' ? null : ov);
    const n = g.items.length;
    const k = g.method ? sampleCount(n) : 0;
    if (g.method === 'scrapping') {
      for (let j = 0; j < k; j++) {
        const item = g.items[Math.floor((j + 0.5) * n / k)];
        const id = g.canon + '#S' + j;
        item.sampleId = id;
        g.samples.push({ id, type: 'scrap', tag: item.code, weight: sampleWeightOf(weights, id) });
      }
    } else if (g.method === 'melting') {
      let best = 0, prefix = null, pad = 3;
      if (g.canon === 'MIX ORNAMENTS') {
        // fixed MX code: 9 pieces -> MX010, whatever code types were pasted
        prefix = 'MX';
        best = n;
      } else {
        g.items.forEach(it => {
          const m = /^(\D*)(\d+)$/.exec(String(it.code));
          if (m && parseInt(m[2], 10) > best) {
            best = parseInt(m[2], 10);
            prefix = m[1];
            pad = Math.max(3, m[2].length);
          }
        });
      }
      if (prefix === null) prefix = g.canon.split(' ').map(w => w[0]).join('');
      for (let j = 0; j < k; j++) {
        const id = g.canon + '#M' + j;
        g.samples.push({ id, type: 'melt', tag: prefix + String(best + 1 + j).padStart(pad, '0'), weight: sampleWeightOf(weights, id) });
      }
    }
    g.sampleWeight = r3(g.samples.reduce((a, s) => a + s.weight, 0));
    g.bill = r3(g.items.reduce((a, it) => a + pw(it.weight), 0));
    g.qty = n + (g.method === 'melting' ? k : 0);
  });
  return groups;
}

function buildRecords(groups) {
  const head = ['GC', 'DESIGN', 'PRODUCT', 'CODE', 'WEIGHT', 'SAMPLE'];
  const rows = [];
  groups.forEach(g => {
    g.items.forEach(it => {
      let sample = '';
      if (it.sampleId) {
        const s = g.samples.find(x => x.id === it.sampleId);
        sample = s.weight > 0 ? `${s.weight.toFixed(2)} SCRAPPING` : 'SCRAPPING';
      }
      rows.push([it.gc, it.design, g.label, it.code, it.weight, sample]);
    });
    // melting sample line (e.g. S009) right after this product's pieces
    let meltNo = 0;
    g.samples.forEach(s => {
      if (s.type === 'melt') rows.push(['', 'X' + (++meltNo), g.label, s.tag, s.weight || '', 'MELTING']);
    });
  });
  return { top: [], head, rows };
}

function buildSummary(groups, reqNo, title) {
  const head = ['S.NO', 'PRODUCT', 'CODE', 'QTY', 'WEIGHT', 'BILL'];
  const rows = groups.map((g, i) => [i + 1, g.label, g.items[0].code, g.qty, r3(g.bill + g.sampleWeight), g.bill]);
  const total = ['TOTAL', '', '',
    rows.reduce((a, r) => a + r[3], 0),
    r3(rows.reduce((a, r) => a + r[4], 0)),
    r3(rows.reduce((a, r) => a + r[5], 0))];
  return { top: [['REQUEST NO - ', reqNo], [title]], head, rows, total };
}

function buildUpload(groups, purity) {
  const head = ['Item Category *', 'Quantity*', 'Item Category Weight  (Gms)*', 'Declared Purity *', 'Tag Id*'];
  const rows = [];
  groups.forEach(g => {
    const cat = CATEGORY[g.canon] || g.label;
    g.items.forEach(it => {
      const s = it.sampleId ? g.samples.find(x => x.id === it.sampleId) : null;
      const w = r3(pw(it.weight) + (s ? s.weight : 0));
      const tag = g.canon === 'BANGLE' ? 'B' + String(it.code).replace(/^\D+/, '') : it.code;
      rows.push([cat, 1, w, purity, tag]);
    });
    g.samples.filter(s => s.type === 'melt').forEach(s => rows.push([cat, 1, s.weight, purity, s.tag]));
  });
  return { top: [], head, rows };
}
function pasteToRows(text) {
  return text.split(/\r?\n/)
    .filter(line => line.trim() !== '')
    .map(line => {
      let cells;
      if (line.includes('\t')) cells = line.split('\t');
      else if (line.includes(',')) cells = line.split(',');
      else {
        cells = line.trim().split(/\s{2,}/);
        if (cells.length === 1) {
          const m = /^(.*?)\s+(\S+)\s+(\S+)$/.exec(line.trim());
          if (m) cells = [m[1], m[2], m[3]];
        }
      }
      cells = cells.map(c => c.trim());
      return cells.length === 3 ? ['', '', ...cells] : cells;
    });
}
/*END CORE*/

  /* ═══ HALLMARK TOOLS — UI wiring (own closure, no changes to existing functions) ═══ */
  const HM = { items: null, overrides: {}, weights: {}, groups: [] };
  const hid = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MIX_MAX = 10;
  const TAB_INFO = {
    'hm-records': { label: 'Hm Records', icon: 'fa fa-list-alt' },
    'hm-summary': { label: 'Hm Summary', icon: 'fa fa-calculator' },
    'hm-upload': { label: 'Hm Upload', icon: 'fa fa-cloud-upload' }
  };

  /* Messages go through the app's own Dynamic Island toast */
  function hmToast(msg, kind) {
    const map = { ok: 'success', success: 'success', warn: 'gold', gold: 'gold', error: 'error', info: 'info' };
    if (typeof window.islandToast === 'function') window.islandToast(msg, map[kind] || 'info');
  }

  function recompute() { HM.groups = buildModel(HM.items, HM.overrides, HM.weights); }

  function autoFill() {
    HM.groups.forEach(g => g.samples.forEach(s => {
      if (HM.weights[s.id] === undefined) HM.weights[s.id] = randomWeight(s.type);
    }));
    recompute();
  }

  function tableHTML(head, rows, total, fmtCols) {
    const cell = (v, fmt) => typeof v === 'number' ? (fmt ? v.toFixed(3) : String(v)) : esc(v == null ? '' : String(v));
    let h = '<table class="data-table"><thead><tr>' + head.map(c => `<th>${esc(c)}</th>`).join('') + '</tr></thead><tbody>';
    rows.forEach(r => { h += '<tr>' + r.map((v, i) => `<td>${cell(v, fmtCols.includes(i))}</td>`).join('') + '</tr>'; });
    if (total) h += '<tr class="hm-total">' + total.map((v, i) => `<td>${cell(v, fmtCols.includes(i))}</td>`).join('') + '</tr>';
    return h + '</tbody></table>';
  }

  function renderSamples() {
    const body = hid('hmSamplesBody');
    if (!HM.groups.length) { body.innerHTML = '<tr><td colspan="5" class="empty-row">No details loaded yet</td></tr>'; return; }
    let html = '';
    HM.groups.forEach(g => {
      const k = g.samples.length;
      const sel = g.method || 'none';
      const select = `<select class="hm-method" data-canon="${esc(g.canon)}">` +
        [['melting', 'Melting'], ['scrapping', 'Scrapping'], ['none', 'Not sampled']]
          .map(([v, t]) => `<option value="${v}"${v === sel ? ' selected' : ''}>${t}</option>`).join('') + '</select>';
      const span = Math.max(1, k);
      const common = `<td rowspan="${span}">${esc(g.label)}</td><td rowspan="${span}">${select}</td><td rowspan="${span}">${g.qty}</td>`;
      if (!k) html += `<tr>${common}<td colspan="2">Not sampled</td></tr>`;
      g.samples.forEach((s, i) => {
        const kind = s.type === 'scrap' ? 'scrapped' : 'melted';
        html += '<tr>' + (i === 0 ? common : '') + `<td>${esc(s.tag)} (${kind})</td>` +
          `<td><input type="number" step="0.001" min="0" class="hm-wt" data-id="${esc(s.id)}" value="${s.weight > 0 ? s.weight.toFixed(2) : ''}" placeholder="0.000"></td></tr>`;
      });
    });
    body.innerHTML = html;
  }

  function renderOutputs() {
    const recWrap = hid('hmRecordsWrap'), sumWrap = hid('hmSummaryWrap'), upWrap = hid('hmUploadWrap');
    if (!HM.groups.length) {
      recWrap.innerHTML = sumWrap.innerHTML = upWrap.innerHTML = '<div class="hm-empty">No details loaded yet</div>';
      hid('hmSummaryTop').innerHTML = '';
      ['hmSumQty', 'hmSumWt', 'hmSumBill'].forEach((id, i) => hid(id).textContent = i ? '0.000' : '0');
      return;
    }
    const rec = buildRecords(HM.groups);
    recWrap.innerHTML = tableHTML(rec.head, rec.rows, null, [4]);

    const sum = buildSummary(HM.groups, hid('hmReqNo').value.trim(), hid('hmTitle').value.trim());
    hid('hmSummaryTop').innerHTML = sum.top.map(r => `<p>${esc(r.join(''))}</p>`).join('');
    sumWrap.innerHTML = tableHTML(sum.head, sum.rows, sum.total, [4, 5]);
    hid('hmSumQty').textContent = sum.total[3];
    hid('hmSumWt').textContent = Number(sum.total[4]).toFixed(3);
    hid('hmSumBill').textContent = Number(sum.total[5]).toFixed(3);

    if (!uploadEnabled()) {
      upWrap.innerHTML = '<div class="hm-empty">Hm Upload is not generated when LICENSE is PARTY</div>';
    } else {
      const up = buildUpload(HM.groups, hid('hmPurity').value.trim());
      upWrap.innerHTML = tableHTML(up.head, up.rows, null, [2]);
    }
  }

  function refreshAll() { renderSamples(); renderOutputs(); }

  /* Party details: LICENSE, PARTY NAME and KT are needed before details can be loaded.
     They make the Summary's second row (LICENSE-PARTY NAME-KT). Hm Upload is not made for PARTY. */
  function partyReady() {
    return !!hid('hmLicense').value && hid('hmParty').value.trim() !== '' && !!hid('hmKT').value;
  }
  function uploadEnabled() {
    return hid('hmLicense').value !== 'PARTY';
  }
  function lockSteps() {
    const ready = partyReady();
    hid('hmDrop').classList.toggle('hm-locked', !ready);
    ['hmBulk', 'hmBulkBtn', 'hmBulkClear'].forEach(id => {
      const el = hid(id);
      el.classList.toggle('hm-locked', !ready);
      el.disabled = !ready;
    });
    hid('hmLockNote').textContent = ready
      ? 'Party details complete. Details step unlocked.'
      : 'Fill LICENSE, PARTY NAME and KT to unlock the details step below.';
  }
  function syncParty() {
    hid('hmTitle').value = [hid('hmLicense').value, hid('hmParty').value.trim(), hid('hmKT').value].filter(Boolean).join('-');
    lockSteps();
    renderOutputs();
  }

  /* Raw rows without field names, e.g. No | Request | GC | DESIGN | PRODUCT | CODE | TAG | WEIGHT | SAMPLE.
     Only the GC, DESIGN, PRODUCT, CODE and WEIGHT values (columns 3, 4, 5, 6 and 8) are taken.
     Anything that is not that layout (headers, 5-column rows, templates) is returned unchanged. */
  function hmPickRawColumns(rows) {
    const cells = rows.map(r => (r || []).map(c => String(c == null ? '' : c).trim()));
    const body = cells.filter(r => r.some(c => c !== ''));
    const isRaw = r => r.length >= 8 && r[2] !== '' && r[3] !== '' && r[4] !== '' && r[5] !== '' &&
      r[7] !== '' && Number.isFinite(parseFloat(r[7].replace(/,/g, '')));
    if (!body.length || !body.every(isRaw)) return rows;
    return body.map(r => [r[2], r[3], r[4], r[5], r[7]]);
  }
  function loadItems(aoa, sourceName) {
    if (!partyReady()) {
      hmToast('Fill LICENSE, PARTY NAME and KT before loading the details', 'error');
      return;
    }
    const parsed = parseSheet(hmPickRawColumns(aoa));
    let items = parsed.items;
    const mixCount = items.filter(it => it.canon === 'MIX ORNAMENTS').length;
    let mixMsg = '';
    if (mixCount > MIX_MAX) {
      let seen = 0;
      items = items.filter(it => {
        if (it.canon !== 'MIX ORNAMENTS') return true;
        seen++;
        return seen <= MIX_MAX;
      });
      mixMsg = ` Mix Ornaments: ${mixCount} pieces pasted. Only the first ${MIX_MAX} are used.`;
    }
    if (!items.length) { hmToast('No piece rows found. Check that the details have product, code and weight columns.', 'error'); return; }
    HM.items = items; HM.overrides = {}; HM.weights = {};
    recompute(); autoFill(); refreshAll();
    showHm('hm-records');
    const skipped = parsed.warnings.length ? ` ${parsed.warnings.length} row(s) skipped.` : '';
    hmToast(`${sourceName}: ${items.length} pieces loaded.${skipped}${mixMsg}`, mixMsg || skipped ? 'warn' : 'ok');
  }

  function handleFile(file) {
    if (!file) return;
    if (typeof window.XLSX === 'undefined') { hmToast('Excel library did not load. Check the internet connection.', 'error'); return; }
    file.arrayBuffer().then(buf => {
      const wb = window.XLSX.read(buf, { type: 'array' });
      const aoa = window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '', raw: true });
      loadItems(aoa, file.name);
    }).catch(err => hmToast('Could not read this file: ' + err.message, 'error'));
  }

  function exportHm(kind) {
    if (!HM.groups.length) { hmToast('Load details first', 'error'); return; }
    if (kind === 'upload' && !uploadEnabled()) { hmToast('Hm Upload is not generated when LICENSE is PARTY', 'error'); return; }
    if (typeof window.XLSX === 'undefined') { hmToast('Excel library did not load. Check the internet connection.', 'error'); return; }
    let aoa, name;
    if (kind === 'records') { const r = buildRecords(HM.groups); aoa = [r.head, ...r.rows]; name = 'Hm Records.xlsx'; }
    else if (kind === 'summary') { const s = buildSummary(HM.groups, hid('hmReqNo').value.trim(), hid('hmTitle').value.trim()); aoa = [...s.top, s.head, ...s.rows, s.total]; name = 'Hm Summary.xlsx'; }
    else { const u = buildUpload(HM.groups, hid('hmPurity').value.trim()); aoa = [u.head, ...u.rows]; name = 'Hm Upload.xlsx'; }
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(aoa), 'Sheet1');
    window.XLSX.writeFile(wb, name);
    hmToast('Downloaded ' + name, 'ok');
  }

  /* ── Panel switching: chips in the Dynamic Island open these panels ── */
  const nav = hid('islandNav');
  function setChips(key) {
    if (!nav) return;
    nav.querySelectorAll('.island-chip[data-tab^="hm-"]').forEach(ch => ch.classList.toggle('active', ch.dataset.tab === key));
  }
  function currentHm() { return Object.keys(TAB_INFO).find(k => hid('panel-' + k).classList.contains('active')) || null; }
  function syncIslandHead() {
    const cur = currentHm(); if (!cur) return;
    hid('islandTitle').textContent = TAB_INFO[cur].label;
    hid('islandIcon').className = TAB_INFO[cur].icon;
    hid('islandSub').textContent = 'You are working in this section';
    hid('islandMiniText').textContent = TAB_INFO[cur].label;
    hid('islandMiniIcon').className = TAB_INFO[cur].icon;
    setChips(cur);
  }
  function showHm(key) {
    document.querySelectorAll('.sidebar-menu > li').forEach(li => li.classList.remove('active'));
    document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.hm-panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + key));
    setChips(key);
    syncIslandHead();
  }
  function hideHm() {
    document.querySelectorAll('.hm-panel').forEach(p => p.classList.remove('active'));
    setChips(null);
  }

  if (nav) {
    Object.keys(TAB_INFO).forEach(k => nav.insertAdjacentHTML('beforeend',
      `<button type="button" class="island-chip" data-tab="${k}"><i class="${TAB_INFO[k].icon}"></i><span>${TAB_INFO[k].label}</span></button>`));
    nav.addEventListener('click', e => {
      const chip = e.target.closest('.island-chip[data-tab^="hm-"]');
      if (!chip) return;
      e.stopPropagation();          /* keep the island's own handler (which knows only host sections) out of this click */
      showHm(chip.dataset.tab);
      const close = hid('islandClose'); if (close) close.click();
    }, true);
  }
  const mini = hid('islandMini');
  if (mini) mini.addEventListener('click', () => setTimeout(syncIslandHead, 0));

  /* Any host section opening hides the Hallmark panels (the host's own switchTab is not changed) */
  const panelObserver = new MutationObserver(recs => {
    if (currentHm() && recs.some(r => r.target.classList.contains('active'))) hideHm();
  });
  document.querySelectorAll('.view-panel').forEach(p => panelObserver.observe(p, { attributes: true, attributeFilter: ['class'] }));

  /* ── Product merge: offered after pasting/uploading external details ── */
  let offeredItems = null, pendingSource = null;
  const MERGE_METHODS = [['melting', 'Melting'], ['scrapping', 'Scrapping'], ['none', 'Not sampled']];

  function openOverlay(html, width) {
    const ov = document.createElement('div');
    ov.className = 'hm-merge-overlay';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;';
    ov.innerHTML = `<div style="background:#fff;color:#222;border-radius:16px;padding:16px;max-width:${width || 560}px;width:100%;max-height:85vh;overflow:auto;border:1px solid rgba(184,134,11,.28);box-shadow:0 18px 50px rgba(0,0,0,.28);font-size:14px;">${html}</div>`;
    document.body.appendChild(ov);
    return ov;
  }
  function closeMergeOverlays() { document.querySelectorAll('.hm-merge-overlay').forEach(o => o.remove()); }
  const BTN = 'padding:8px 16px;border-radius:6px;border:1px solid #bbb;background:#f5f5f5;cursor:pointer;';
  const BTN_PRIMARY = 'padding:8px 16px;border-radius:6px;border:0;background:#2563eb;color:#fff;cursor:pointer;';

  function askMix() {
    const ov = openOverlay(`<h3 style="margin:0 0 14px">Do you want to mix the products?</h3>
      <div style="display:flex;gap:10px;justify-content:flex-end">
        <button id="hmMixNo" type="button" style="${BTN}">No</button>
        <button id="hmMixYes" type="button" style="${BTN_PRIMARY}">Yes</button>
      </div>`, 420);
    ov.querySelector('#hmMixNo').onclick = closeMergeOverlays;
    ov.querySelector('#hmMixYes').onclick = () => { closeMergeOverlays(); openMergeModule(); };
  }

  function ensureMergeCss() {
    if (document.getElementById('hm-merge-css')) return;
    const css = `
      .hmm-ov{position:fixed;inset:0;background:rgba(15,23,42,.55);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;}
      .hmm-card{width:100%;max-width:500px;background:#fff;color:#111827;border-radius:16px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.35);font-family:inherit;}
      .hmm-head{padding:14px 18px;background:linear-gradient(135deg,#111827,#1f2937 60%,#3b2f12);color:#fff;}
      .hmm-title{font-size:15px;font-weight:700;letter-spacing:.02em;}
      .hmm-title span{color:#f5c14b;}
      .hmm-sub{font-size:11px;color:#cbd5e1;margin-top:3px;line-height:1.4;}
      .hmm-selcount{padding:4px 10px;border-radius:999px;background:rgba(245,193,75,.15);color:#f5c14b;font-size:11px;font-weight:700;border:1px solid rgba(245,193,75,.4);white-space:nowrap;}
      .hmm-selcount.full{background:#f5c14b;color:#111827;}
      .hmm-body{padding:12px 14px;max-height:60vh;overflow:auto;}
      .hmm-grid{display:grid;grid-template-columns:30px 1fr 112px 132px;gap:8px;align-items:center;}
      .hmm-cols{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#6b7280;padding:2px 10px 8px;font-weight:700;}
      .hmm-row{padding:8px 10px;border-radius:12px;border:1px solid #eceff3;background:#fff;margin-bottom:6px;transition:all .15s ease;}
      .hmm-row:hover{border-color:#e9cf85;background:#fffdf6;box-shadow:0 2px 8px rgba(184,134,11,.08);}
      .hmm-row.on{border-color:#d4a017;background:linear-gradient(90deg,#fff9e6,#ffffff);}
      .hmm-idx{width:26px;height:26px;border-radius:50%;background:#f3f4f6;color:#374151;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;}
      .hmm-row.on .hmm-idx{background:#b8860b;color:#fff;}
      .hmm-name{font-weight:600;font-size:13px;}
      .hmm-count{display:inline-block;margin-left:6px;padding:1px 8px;border-radius:999px;background:#eef2ff;color:#3730a3;font-size:10px;font-weight:700;}
      .hmm-pick{border:1px solid #d1d5db;background:#fff;color:#374151;border-radius:999px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;transition:all .15s ease;white-space:nowrap;}
      .hmm-pick:hover{border-color:#d4a017;color:#8a6420;}
      .hmm-pick[aria-pressed="true"]{background:linear-gradient(135deg,#f5c14b,#b8860b);border-color:transparent;color:#fff;box-shadow:0 4px 12px rgba(184,134,11,.35);}
      .hmm-sel{width:100%;padding:6px 8px;font-size:12px;border:1px solid #d1d5db;border-radius:8px;background:#fff;color:#111827;}
      .hmm-sel:focus{outline:none;border-color:#b8860b;box-shadow:0 0 0 3px rgba(184,134,11,.2);}
      .hmm-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-top:1px solid #eceff3;background:#fafafa;}
      .hmm-mix{font-size:12px;color:#374151;display:flex;gap:6px;align-items:center;cursor:pointer;}
      .hmm-mix input{accent-color:#b8860b;}
      .hmm-btn{border-radius:999px;padding:7px 14px;font-size:12px;font-weight:700;cursor:pointer;border:1px solid #d1d5db;background:#fff;color:#374151;}
      .hmm-btn:hover{border-color:#9ca3af;}
      .hmm-btn-primary{border:0;background:linear-gradient(135deg,#f5c14b,#b8860b);color:#fff;box-shadow:0 6px 16px rgba(184,134,11,.35);}
      .hmm-btn-primary:hover{filter:brightness(1.05);}
      .hmm-ov{animation:hmmFade .28s ease both;}
      @keyframes hmmFade{from{opacity:0;}to{opacity:1;}}
      .hmm-card{animation:hmmIn .5s cubic-bezier(.2,.9,.3,1.2) both;}
      @keyframes hmmIn{from{opacity:0;transform:translateY(22px) scale(.93);}to{opacity:1;transform:none;}}
      .hmm-head{position:relative;overflow:hidden;}
      .hmm-head::after{content:'';position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(245,193,75,.20) 50%,transparent 70%);transform:translateX(-100%);animation:hmmShine 3s ease-in-out infinite;pointer-events:none;}
      @keyframes hmmShine{to{transform:translateX(100%);}}
      .hmm-row{animation:hmmRow .4s ease both;animation-delay:calc(var(--i,0) * 55ms + 140ms);transition:transform .18s ease,box-shadow .2s ease,border-color .2s ease,background .2s ease;}
      @keyframes hmmRow{from{opacity:0;transform:translateX(-12px);}to{opacity:1;transform:none;}}
      .hmm-row:hover{transform:translateX(2px);}
      .hmm-row.on{border-left:3px solid #d4a017;box-shadow:0 0 0 3px rgba(245,193,75,.16),0 8px 22px rgba(184,134,11,.18);}
      .hmm-row.on .hmm-idx{animation:hmmGlow 1.8s ease-in-out infinite;}
      @keyframes hmmGlow{0%,100%{box-shadow:0 0 0 0 rgba(184,134,11,.5);}50%{box-shadow:0 0 0 6px rgba(184,134,11,0);}}
      .hmm-pick{transition:transform .15s ease,background .2s ease,box-shadow .2s ease,color .2s ease,border-color .2s ease;}
      .hmm-pick:active{transform:scale(.93);}
      .hmm-pick.pop{animation:hmmPop .4s cubic-bezier(.3,1.4,.5,1);}
      @keyframes hmmPop{0%{transform:scale(.78);}60%{transform:scale(1.1);}100%{transform:scale(1);}}
      .hmm-selcount.bump{animation:hmmBump .4s ease;}
      @keyframes hmmBump{0%{transform:scale(.9);}50%{transform:scale(1.14);}100%{transform:scale(1);}}
      .hmm-btn{transition:filter .15s ease,border-color .15s ease;}
      .hmm-sel{transition:border-color .2s ease,box-shadow .2s ease;}
      @media (prefers-reduced-motion:reduce){.hmm-ov,.hmm-card,.hmm-row,.hmm-head::after,.hmm-row.on .hmm-idx,.hmm-pick.pop,.hmm-selcount.bump{animation:none !important;}}
    `;
    const st = document.createElement('style');
    st.id = 'hm-merge-css';
    st.textContent = css;
    document.head.appendChild(st);
  }

  function setPick(btn, on) {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.textContent = on ? '\u2713 Selected' : 'Select';
    btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
    const row = btn.closest('.hmm-row');
    if (row) row.classList.toggle('on', on);
    const ov = btn.closest('.hmm-ov');
    const counter = ov && ov.querySelector('.hmm-selcount');
    if (counter) {
      const n = ov.querySelectorAll('.hmMergePick[aria-pressed="true"]').length;
      counter.textContent = n + ' / 2 selected';
      counter.classList.toggle('full', n === 2);
      counter.classList.remove('bump'); void counter.offsetWidth; counter.classList.add('bump');
    }
  }

  function openMergeModule() {
    if (!HM.groups.length) return;
    ensureMergeCss();
    const rowsHtml = HM.groups.map((g, i) => {
      const sel = g.method || 'none';
      const opts = MERGE_METHODS.map(([v, t]) => `<option value="${v}"${v === sel ? ' selected' : ''}>${t}</option>`).join('');
      return `<div class="hmm-row" style="--i:${i}"><div class="hmm-grid">
        <span class="hmm-idx">${i + 1}</span>
        <span class="hmm-name">${esc(g.label)}<span class="hmm-count">${g.items.length} pcs</span></span>
        <span><button type="button" class="hmm-pick hmMergePick" data-canon="${esc(g.canon)}" aria-pressed="false">Select</button></span>
        <span><select class="hmm-sel hmMergeMethod" data-canon="${esc(g.canon)}">${opts}</select></span>
      </div></div>`;
    }).join('');
    const ov = document.createElement('div');
    ov.className = 'hm-merge-overlay hmm-ov';
    ov.innerHTML = `<div class="hmm-card" role="dialog" aria-label="Product Merge">
      <div class="hmm-head">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
          <div class="hmm-title"><span>&#9670;</span> Product Merge</div>
          <span class="hmm-selcount">0 / 2 selected</span>
        </div>
        <div class="hmm-sub">Select 2 products. The one with more pieces stays as the main product; the other one's pieces move into it and continue its code sequence.</div>
      </div>
      <div class="hmm-body">
        <div class="hmm-grid hmm-cols"><span>S.No.</span><span>Product Name</span><span>Merge Sample</span><span>Sample Method</span></div>
        ${rowsHtml}
      </div>
      <div class="hmm-foot">
        <label class="hmm-mix"><input type="checkbox" id="hmMergeMix"> Name merged product MIX ORNAMENTS (MX001, MX002 ...)</label>
        <div style="display:flex;gap:8px;">
          <button id="hmMergeCancel" type="button" class="hmm-btn">Close</button>
          <button id="hmMergeApply" type="button" class="hmm-btn hmm-btn-primary">Merge selected 2</button>
        </div>
      </div>
    </div>`;
    document.body.appendChild(ov);
    const picks = [...ov.querySelectorAll('.hmMergePick')];
    picks.forEach(btn => btn.addEventListener('click', () => {
      const on = btn.getAttribute('aria-pressed') === 'true';
      if (!on && picks.filter(x => x.getAttribute('aria-pressed') === 'true').length >= 2) {
        hmToast('Select only 2 products at a time.', 'error');
        return;
      }
      setPick(btn, !on);
    }));
    ov.querySelector('#hmMergeCancel').onclick = closeMergeOverlays;
    ov.querySelector('#hmMergeApply').onclick = () => {
      const canons = picks.filter(x => x.getAttribute('aria-pressed') === 'true').map(x => x.dataset.canon);
      if (canons.length !== 2) { hmToast('Select exactly 2 products to merge.', 'error'); return; }
      const methods = {};
      ov.querySelectorAll('.hmMergeMethod').forEach(sel => { methods[sel.dataset.canon] = sel.value; });
      const asMix = ov.querySelector('#hmMergeMix').checked;
      applyMerge(canons, methods, asMix);
      closeMergeOverlays();
      openMergeModule();   /* show the updated product list for the next pair */
    };
  }

  /* Parses a code like "B004" or "BR 001" into prefix, number and width */
  function splitCode(code) {
    const m = String(code).match(/^(.*?)(\d+)$/);
    return m ? { p: m[1], n: parseInt(m[2], 10), w: m[2].length } : null;
  }

  /* Merges the 2 ticked products. The product with more pieces is the primary; the other product's pieces
     move into it and continue its code sequence (B001-B004 + BR001-BR002 -> B005, B006).
     Original codes are kept in origCode for the red display. */
  function applyMerge(canons, methods, asMix) {
    const sel = HM.groups.filter(g => canons.includes(g.canon));
    const primary = sel.reduce((best, g) => (g.items.length > best.items.length ? g : best), sel[0]);
    const selSet = new Set(canons);
    const keepOrig = (it) => (it.origCode || it.code);
    let items;
    if (asMix) {
      let start = 1;
      HM.items.forEach(it => {
        if (selSet.has(it.canon) || it.canon !== 'MIX ORNAMENTS') return;
        const sp = splitCode(it.code);
        if (sp && sp.p === 'MX' && sp.n >= start) start = sp.n + 1;
      });
      let k = 0;
      items = HM.items.map(it => {
        if (!selSet.has(it.canon)) return it;
        const code = 'MX' + String(start + k++).padStart(3, '0');
        return Object.assign({}, it, {
          canon: 'MIX ORNAMENTS', label: 'MIX ORNAMENTS', code,
          origCode: it.code !== code ? keepOrig(it) : it.origCode,
          origProduct: it.origProduct || it.label
        });
      });
      canons.forEach(c => { delete HM.overrides[c]; });
      HM.overrides['MIX ORNAMENTS'] = methods[primary.canon] || 'none';
    } else {
      const moved = new Set(canons.filter(c => c !== primary.canon));
      const sp = primary.items.map(i => splitCode(i.code)).filter(Boolean);
      const base = sp.length ? sp[0] : null;
      const start = base ? Math.max(...sp.map(x => x.n)) + 1 : 1;
      let k = 0;
      items = HM.items.map(it => {
        if (!moved.has(it.canon)) return it;
        const code = base ? base.p + String(start + k++).padStart(base.w, '0') : primary.items[0].code;
        return Object.assign({}, it, {
          canon: primary.canon, label: primary.label, code,
          origCode: keepOrig(it),
          origProduct: it.origProduct || it.label
        });
      });
      moved.forEach(c => { delete HM.overrides[c]; });
      HM.overrides[primary.canon] = methods[primary.canon] || 'none';
    }
    const target = asMix ? 'MIX ORNAMENTS' : primary.canon;
    const cmpCode = (a, b) => {
      const x = splitCode(a.code), y = splitCode(b.code);
      if (x && y) return x.p !== y.p ? (x.p < y.p ? -1 : 1) : x.n - y.n;
      return String(a.code).localeCompare(String(b.code));
    };
    const sortedT = items.filter(it => it.canon === target).sort(cmpCode);
    let placed = false;
    const ordered = [];
    items.forEach(it => {
      if (it.canon !== target) { ordered.push(it); return; }
      if (!placed) { ordered.push(...sortedT); placed = true; }
    });
    HM.items = ordered;
    offeredItems = HM.items;
    recompute(); autoFill(); refreshAll();
    hmToast(asMix ? 'Products merged as MIX ORNAMENTS (MX codes).' : `Merged into ${primary.label}. Codes continue from its own sequence.`, 'ok');
  }

  /* Offer the merge once for every newly loaded set of details (pasted, uploaded or sample) */
  function maybeOfferMerge() {
    if (!HM.items || HM.items === offeredItems) return;
    offeredItems = HM.items; pendingSource = null;
    askMix();
  }
  const _refreshAll = refreshAll;
  refreshAll = function () { _refreshAll(); maybeOfferMerge(); };

  /* Original product code of each merged piece, shown in red next to its weight (on screen only) */
  function markOriginalCodes() {
    if (!HM.groups.length) return;
    const origs = [];
    HM.groups.forEach(g => {
      const src = HM.items.filter(it => it.canon === g.canon);
      g.items.forEach((it, i) => origs.push(src[i] && src[i].origCode ? src[i].origCode : null));
      g.samples.filter(s => s.type === 'melt').forEach(() => origs.push(null));
    });
    hid('hmRecordsWrap').querySelectorAll('tbody tr').forEach((tr, i) => {
      const td = tr.children[4];
      if (origs[i] && td) td.insertAdjacentHTML('beforeend', ` <span class="hm-orig-code" style="color:#dc2626;font-weight:700">(orig ${esc(origs[i])})</span>`);
    });
  }
  const _renderOutputs = renderOutputs;
  renderOutputs = function () { _renderOutputs(); markOriginalCodes(); };

  hid('hmBulkBtn').addEventListener('click', () => { pendingSource = 'paste'; }, true);
  hid('hmFile').addEventListener('change', () => { pendingSource = 'file'; }, true);
  hid('hmDrop').addEventListener('drop', () => { pendingSource = 'file'; }, true);
  hid('hmSampleBtn').addEventListener('click', () => { pendingSource = 'sample'; }, true);

  /* Merge Products button above the Hm Records table */
  (function addMergeButton() {
    const wrap = hid('hmRecordsWrap');
    if (!wrap || !wrap.parentNode) return;
    const row = document.createElement('div');
    row.className = 'hmm-open-row';
    row.innerHTML = '<button type="button" class="hmm-open" id="hmOpenMerge">Merge Products</button>';
    wrap.parentNode.insertBefore(row, wrap);
    row.querySelector('#hmOpenMerge').addEventListener('click', () => {
      if (!HM.items || !HM.groups.length) { hmToast('Paste or upload details first, then merge.', 'error'); return; }
      openMergeModule();
    });
  })();

  /* ── Events ── */
  const drop = hid('hmDrop'), fileIn = hid('hmFile');
  drop.addEventListener('click', () => fileIn.click());
  fileIn.addEventListener('change', e => { handleFile(e.target.files[0]); e.target.value = ''; });
  ['dragover', 'dragenter'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('drag-over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('drag-over'); }));
  drop.addEventListener('drop', e => handleFile(e.dataTransfer.files[0]));

  hid('hmBulkBtn').addEventListener('click', () => {
    const text = hid('hmBulk').value;
    if (!text.trim()) { hmToast('Paste the details first.', 'error'); return; }
    loadItems(pasteToRows(text), 'Pasted details');
  });
  hid('hmBulkClear').addEventListener('click', () => { hid('hmBulk').value = ''; });

  /* ── Hm Records: download blank template and load sample records ── */
  function hmDownloadTemplate() {
    const csv = 'GC,DESIGN,PRODUCT,CODE,WEIGHT\n';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'Hm_Records_Template.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    hmToast('Template downloaded. Fill it in and load it here.', 'ok');
  }
  const HM_SAMPLE_TEXT = "OCMEP204729\t117994\tBANGLE\tB001\t11.571\nOOOPA206642\t113905\tBANGLE\tB002\t11.112\nOOOSA205230\t65379\tBRACELET\tBR001\t12.464\nOOOPA206791\t96475ON\tNECKLACE\tCP001\t7.602\nOOOPA206791\t96475ON\tNECKLACE\tCP002\t8\nOOOPA206791\t96475ON\tNECKLACE\tCP003\t7.852\nOOOPA206791\t96475ON\tNECKLACE\tCP004\t7.893\nOOOPA206791\t96475ON\tNECKLACE\tCP005\t7.882\nOOOPA206791\t96475ON\tNECKLACE\tCP006\t7.669\nOCMOS205839\t120992ON\tNECKLACE\tN001\t10.585\nOCMOS204722\t120671ON\tNECKLACE\tN002\t15.437\nOCMOS204722\t120671ON\tNECKLACE\tN003\t15.446\nOCMOS204722\t120673ON\tNECKLACE\tN004\t13.646\nOCMOS205994\t120673ON\tNECKLACE\tN005\t14.962\nOTESO206239\t99669\tPENDANT\tP001\t5.15\nOTESO206240\t99669\tPENDANT\tP002\t5.106\nOTESO206237\t99669\tPENDANT\tP003\t5.22\nOTESO206241\t99669\tPENDANT\tP004\t5.185\nOOESA204716\t98703\tRING\tR001\t6.032\nOCMOS204909\t101001\tRING\tR003\t7.323\nOOESA205998\t119193\tRING\tR003\t10.191\nOOESA205998\t119194A\tRING\tR004\t10.144\nOOESA205998\t119195A\tRING\tR005\t8.203\nROOSA205210\t96099OS\tSTUD\tS001\t1.946\nROOSA205210\t96099OS\tSTUD\tS002\t1.946\nRCMOS206285\t121304OS\tSTUD\tS003\t2.199\nRCMOS206285\t121304OS\tSTUD\tS004\t2.199\nRCMOS206258\t119464\tSTUD\tS005\t2.1005\nRCMOS206258\t119464\tSTUD\tS006\t2.1005\nOOOPA206793\t103063\tSTUD\tS007\t1.7975\nOOOPA206793\t103063\tSTUD\tS008\t1.7975\nOOOPA206793\t103063\tSTUD\tS009\t1.823\nOOOPA206793\t103063\tSTUD\tS010\t1.823\nOOOPA206793\t103063\tSTUD\tS011\t1.8285\nOOOPA206793\t103063\tSTUD\tS012\t1.8285\nOOOPA206793\t103063\tSTUD\tS013\t1.828\nOOOPA206793\t103063\tSTUD\tS014\t1.828\nOOOPA206793\t103063\tSTUD\tS015\t1.8265\nOOOPA206793\t103063\tSTUD\tS016\t1.8265\nRCMOS206284\t122275\tSTUD\tS017\t2.515\nRCMOS206284\t122275\tSTUD\tS018\t2.515\nROOPA207694\t96972\tSTUD\tS019\t1.471\nROOPA207694\t96972\tSTUD\tS020\t1.471\nOOOSA206639\t92874\tSTUD\tS021\t3.036\nOOOSA206639\t92874\tSTUD\tS022\t3.036\nOOOSA206639\t92874\tSTUD\tS023\t2.9965\nOOOSA206639\t92874\tSTUD\tS024\t2.9965";
  function hmLoadSampleData() {
    loadItems(pasteToRows(HM_SAMPLE_TEXT), 'Sample records');
  }
  hid('hmTemplateBtn').addEventListener('click', hmDownloadTemplate);
  hid('hmSampleBtn').addEventListener('click', hmLoadSampleData);

  hid('hmResetBtn').addEventListener('click', () => {
    HM.items = null; HM.overrides = {}; HM.weights = {}; HM.groups = [];
    hid('hmBulk').value = '';
    hid('hmFile').value = '';
    hid('hmReqNo').value = '';
    hid('hmLicense').value = '';
    hid('hmParty').value = '';
    hid('hmKT').value = '';
    hid('hmTitle').value = '';
    hid('hmPurity').value = '22K916';
    lockSteps();
    refreshAll();
    hmToast('Everything has been reset', 'ok');
  });

  hid('hmRegenBtn').addEventListener('click', () => {
    if (!HM.items) { hmToast('Load details first', 'error'); return; }
    HM.weights = {}; autoFill(); refreshAll();
    hmToast('Random weights regenerated', 'ok');
  });

  hid('panel-hm-records').addEventListener('input', e => {
    if (!e.target.classList.contains('hm-wt')) return;
    HM.weights[e.target.dataset.id] = parseFloat(e.target.value) || 0;
    recompute(); renderOutputs();
  });
  hid('panel-hm-records').addEventListener('change', e => {
    if (!e.target.classList.contains('hm-method')) return;
    HM.overrides[e.target.dataset.canon] = e.target.value;
    recompute(); autoFill(); refreshAll();
  });
  hid('hmLicense').addEventListener('change', syncParty);
  hid('hmKT').addEventListener('change', syncParty);
  hid('hmParty').addEventListener('input', syncParty);
  ['hmReqNo', 'hmPurity'].forEach(id => hid(id).addEventListener('input', renderOutputs));
  document.querySelectorAll('[data-hm-export]').forEach(b => b.addEventListener('click', () => exportHm(b.dataset.hmExport)));

  /* ── Copy details (tab-separated, pastes straight into Excel) ── */
  /* Records as a grid: one row per line, with a flag for lines to highlight
     (scrapping sample pieces and melting X1, X2, ... lines, yellow with red text like 2.xlsx) */
  function recordsGrid() {
    const BW = 7;
    const nb = HM.groups.length;
    const EMPTY = () => ['', '', '', '', '', '', ''];
    const blocks = HM.groups.map(g => {
      const seq = [];
      const src = HM.items.filter(x => x.canon === g.canon);
      const origOf = idx => src[idx] && src[idx].origCode;
      const scrapNote = it => {
        const s = g.samples.find(x => x.id === it.sampleId);
        return s.weight > 0 ? `${s.weight.toFixed(3)} SCRAPPING` : 'SCRAPPING';
      };
      // a scrap sample that falls on an original-code line is shown on the nearest plain line instead
      const moved = new Map();
      g.items.forEach((it, idx) => {
        if (!(it.sampleId && origOf(idx))) return;
        const plain = j => !g.items[j].sampleId && !origOf(j) && !moved.has(j);
        let t = -1;
        for (let j = idx + 1; j < g.items.length && t < 0; j++) if (plain(j)) t = j;
        for (let j = idx - 1; j >= 0 && t < 0; j--) if (plain(j)) t = j;
        if (t >= 0) moved.set(t, scrapNote(it));
      });
      g.items.forEach((it, idx) => {
        let note = '', hl = false, red = false;
        const orig = origOf(idx);
        if (orig) { note = `${orig}`; red = true; }
        else if (it.sampleId) { note = scrapNote(it); hl = true; }
        else if (moved.has(idx)) { note = moved.get(idx); hl = true; }
        seq.push({ cells: [it.gc, it.design, g.label, it.code, it.weight.toFixed(3), note, ''], hl, red });
      });
      seq.push({ cells: ['', '', 'TOTAL', '', g.bill.toFixed(3), '', ''], hl: false });
      seq.push({ cells: EMPTY(), hl: false });
      if (g.method === 'melting') {
        g.samples.filter(s => s.type === 'melt').forEach((m, mi) =>
          seq.push({ cells: ['', 'X' + (mi + 1), g.label, m.tag, m.weight.toFixed(3), 'MELTING', ''], hl: true, dataOnly: true }));
      }
      return seq;
    });
    const rowCount = Math.max(0, ...blocks.map(b => b.length));
    const out = [];
    const head = new Array(nb * BW).fill('');
    HM.groups.forEach((g, gi) => ['GC', 'DESIGN', 'PRODUCT', 'CODE', 'WEIGHT'].forEach((h, j) => { head[gi * BW + j] = h; }));
    out.push({ cells: head, hl: new Array(nb * BW).fill(false) });
    for (let r = 0; r < rowCount; r++) {
      const cells = new Array(nb * BW).fill('');
      const hl = new Array(nb * BW).fill(false);
      const red = new Array(nb * BW).fill(false);
      blocks.forEach((seq, gi) => {
        const item = seq[r];
        if (!item) return;
        item.cells.forEach((v, j) => { cells[gi * BW + j] = v; });
        // highlight the six data cells of the line, not the spacer
        if (item.hl) for (let j = 0; j < 6; j++) if (!item.dataOnly || item.cells[j] !== '') hl[gi * BW + j] = true;
        if (item.red) red[gi * BW + 5] = true;
      });
      out.push({ cells, hl, red });
    }
    return out;
  }

  /* Column widths sized from each column's longest value, so every value shows fully on one line */
  function fitWidths(grid, spacerEvery) {
    const n = Math.max(...grid.map(r => r.length));
    const chars = Array(n).fill(0);
    grid.forEach(r => r.forEach((v, i) => { chars[i] = Math.max(chars[i], String(v).length); }));
    return chars.map((c, i) => {
      if (spacerEvery && i % spacerEvery === spacerEvery - 1) return 12;   // narrow spacer column
      return Math.max(40, Math.ceil((c * 7 + 14) * 0.75));                  // points
    });
  }

  function colsHTML(ptWidths) {
    return '<colgroup>' + ptWidths.map(pt => `<col width="${Math.round(pt * 4 / 3)}" style="width:${pt}pt;">`).join('') + '</colgroup>';
  }

  function recordsHTML() {
    const esc2 = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const grid = recordsGrid();
    const BASE = 'height:15pt;vertical-align:middle;text-align:center;white-space:nowrap;';
    const rows = grid.map((r, ri) => {
      const cells = r.cells.map((v, i) => {
        const blk = Math.floor(i / 7) * 7;
        const totalCell = r.cells[blk + 2] === 'TOTAL' && (i - blk === 2 || i - blk === 4);
        const colour = r.hl[i] ? 'background-color:#FFFF00;color:#FF0000;' : '';
        const bold = (r.hl[i] || ri === 0 || totalCell) ? 'font-weight:bold;' : '';
        const tot = r.cells[blk + 2] === 'TOTAL';
        if (tot && i - blk === 2) return `<td colspan="2" style="${BASE}font-weight:bold;">TOTAL</td>`;
        if (tot && i - blk === 3) return '';
        const redTxt = r.red && r.red[i] ? 'color:#FF0000;font-weight:bold;text-align:left;' : '';
        return `<td style="${BASE}${colour}${redTxt}${bold}">${v === '' ? '&nbsp;' : esc2(v)}</td>`;
      }).join('');
      return `<tr height="20" style="height:15pt;mso-height-source:userset;">${cells}</tr>`;
    });
    const pt = fitWidths(grid.map(r => r.cells), 7);
    return '<table style="border-collapse:collapse;font-family:Calibri,Arial,sans-serif;font-size:11pt;">' +
      colsHTML(pt) + rows.join('') + '</table>';
  }

  /* Summary copy, laid out like the image: rows 1 and 2 merged and centred (green / yellow),
     header row and product rows bold, TOTAL row bold, every cell centred, every cell bordered. */
  function summaryHTML() {
    const esc2 = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const s = buildSummary(HM.groups, hid('hmReqNo').value.trim(), hid('hmTitle').value.trim());
    const BASE = 'border:0.5pt solid #000000;height:15pt;text-align:center;vertical-align:middle;white-space:nowrap;';
    const BOLD = 'font-weight:bold;';
    const cell = (v, extra, span) => {
      const cs = span > 1 ? ` colspan="${span}"` : '';
      return `<td${cs} style="${BASE}${extra}">${v === '' ? '&nbsp;' : esc2(v)}</td>`;
    };
    const fmt = (v, i) => (i === 4 || i === 5) ? Number(v).toFixed(3) : String(v);
    const tr = inner => `<tr height="20" style="height:15pt;mso-height-source:userset;">${inner}</tr>`;
    const out = [];
    out.push(tr(cell(s.top[0].join(''), BOLD + 'background-color:#47D45A;', 6)));
    out.push(tr(cell(s.top[1].join(''), BOLD + 'background-color:#FFFF00;', 6)));
    out.push(tr(s.head.map(h => cell(h, BOLD, 1)).join('')));
    s.rows.forEach(r => out.push(tr(r.map((v, i) => cell(fmt(v, i), '', 1)).join(''))));
    out.push(tr(cell('TOTAL', BOLD, 3) + s.total.slice(3).map((v, k) => cell(fmt(v, k + 3), BOLD, 1)).join('')));
    const body = [s.head, ...s.rows.map(r => r.map((v, i) => fmt(v, i))), s.total.slice(3).map((v, k) => fmt(v, k + 3))];
    const pt = fitWidths(body.map((row, idx) => idx === 2 ? row : row), 0);
    return '<table style="border-collapse:collapse;font-family:Calibri,Arial,sans-serif;font-size:11pt;">' +
      colsHTML(pt) + out.join('') + '</table>';
  }

  function uploadHTML() {
    const esc2 = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const u = buildUpload(HM.groups, hid('hmPurity').value.trim());
    const BASE = 'height:15pt;text-align:center;vertical-align:middle;white-space:nowrap;';
    const fmt = (v, i) => i === 2 ? Number(v).toFixed(3) : String(v);
    const all = [u.head, ...u.rows.map(r => r.map((v, i) => fmt(v, i)))];
    const pt = fitWidths(all, 0);
    const tr = inner => `<tr height="20" style="height:15pt;mso-height-source:userset;">${inner}</tr>`;
    const cell = (v, bold) => `<td style="${BASE}${bold ? 'font-weight:bold;' : ''}">${v === '' ? '&nbsp;' : esc2(v)}</td>`;
    const rows = [tr(u.head.map(h => cell(h, true)).join(''))];
    u.rows.forEach(r => rows.push(tr(r.map((v, i) => cell(fmt(v, i), false)).join(''))));
    return '<table style="border-collapse:collapse;font-family:Calibri,Arial,sans-serif;font-size:11pt;">' + colsHTML(pt) + rows.join('') + '</table>';
  }

  function copyRich(html, text) {
    if (navigator.clipboard && window.ClipboardItem && window.isSecureContext) {
      const item = new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([text], { type: 'text/plain' })
      });
      return navigator.clipboard.write([item]).catch(() => fallbackRich(html, text));
    }
    return fallbackRich(html, text);
  }
  function fallbackRich(html, text) {
    return new Promise((resolve, reject) => {
      const box = document.createElement('div');
      box.contentEditable = 'true';
      box.style.position = 'fixed'; box.style.left = '-9999px'; box.style.top = '0';
      box.innerHTML = html;
      document.body.appendChild(box);
      const range = document.createRange();
      range.selectNodeContents(box);
      const sel = window.getSelection();
      sel.removeAllRanges(); sel.addRange(range);
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      sel.removeAllRanges(); box.remove();
      if (ok) resolve();
      else fallbackCopy(text).then(resolve, reject);
    });
  }

  function buildCopyText(kind) {
    const tab = (cells) => cells.join('\t');
    if (kind === 'records') return recordsGrid().map(r => r.cells.join('\t')).join('\n');
    if (kind === 'summary') {
      const s = buildSummary(HM.groups, hid('hmReqNo').value.trim(), hid('hmTitle').value.trim());
      const lines = [s.top[0].join(''), s.top[1].join(''), tab(s.head)];
      const fmt = (row, wcols) => row.map((v, i) => wcols.includes(i) ? Number(v).toFixed(3) : String(v));
      s.rows.forEach(r => lines.push(tab(fmt(r, [4, 5]))));
      lines.push(tab(fmt(s.total, [4, 5])));
      return lines.join('\n');
    }
    const u = buildUpload(HM.groups, hid('hmPurity').value.trim());
    const lines = [tab(u.head)];
    u.rows.forEach(r => lines.push(tab(r.map((v, i) => i === 2 ? Number(v).toFixed(3) : String(v)))));
    return lines.join('\n');
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return fallbackCopy(text);
  }
  function fallbackCopy(text) {
    return new Promise((resolve, reject) => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      ok ? resolve() : reject(new Error('copy blocked'));
    });
  }

  document.querySelectorAll('[data-hm-copy]').forEach(b => b.addEventListener('click', () => {
    if (!HM.groups.length) { hmToast('Load details first', 'error'); return; }
    const kind = b.dataset.hmCopy;
    if (kind === 'upload' && !uploadEnabled()) { hmToast('Hm Upload is not generated when LICENSE is PARTY', 'error'); return; }
    const p = kind === 'records'
      ? copyRich(recordsHTML(), buildCopyText('records'))
      : kind === 'summary'
        ? copyRich(summaryHTML(), buildCopyText('summary'))
        : kind === 'upload'
          ? copyRich(uploadHTML(), buildCopyText('upload'))
          : copyToClipboard(buildCopyText(kind));
    p.then(
      () => hmToast('Details copied. Paste into Excel or chat.', 'ok'),
      () => hmToast('Copy was blocked by the browser. Select the table and copy manually.', 'error'));
  }));

  lockSteps();
  renderOutputs();
  /* ── Hm Records copy: product records, then Hm Summary, then Hm Upload (side by side) ── */
  const esc2 = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function hmSideRecords() {
    const grid = recordsGrid();
    const BASE = 'height:15pt;vertical-align:middle;text-align:center;white-space:nowrap;';
    const rows = grid.map((r, ri) => ({
      html: r.cells.map((v, i) => {
        const blk = Math.floor(i / 7) * 7;
        const totalCell = r.cells[blk + 2] === 'TOTAL' && (i - blk === 2 || i - blk === 4);
        const colour = r.hl[i] ? 'background-color:#FFFF00;color:#FF0000;' : '';
        const bold = (r.hl[i] || ri === 0 || totalCell) ? 'font-weight:bold;' : '';
        const tot = r.cells[blk + 2] === 'TOTAL';
        if (tot && i - blk === 2) return `<td colspan="2" style="${BASE}font-weight:bold;">TOTAL</td>`;
        if (tot && i - blk === 3) return '';
        const redTxt = r.red && r.red[i] ? 'color:#FF0000;font-weight:bold;text-align:left;' : '';
        return `<td style="${BASE}${colour}${redTxt}${bold}">${v === '' ? '&nbsp;' : esc2(v)}</td>`;
      }).join(''),
      txt: r.cells
    }));
    return { cols: grid[0].cells.length, widths: fitWidths(grid.map(r => r.cells), 7), rows };
  }
  function hmSideSummary() {
    const s = buildSummary(HM.groups, hid('hmReqNo').value.trim(), hid('hmTitle').value.trim());
    const BASE = 'border:0.5pt solid #000000;height:15pt;text-align:center;vertical-align:middle;white-space:nowrap;';
    const BOLD = 'font-weight:bold;';
    const td = (v, extra, span) => `<td${span > 1 ? ` colspan="${span}"` : ''} style="${BASE}${extra}">${v === '' || v == null ? '&nbsp;' : esc2(v)}</td>`;
    const fmt = (v, i) => (i === 4 || i === 5) ? Number(v).toFixed(3) : String(v);
    const rows = [];
    rows.push({ html: td(s.top[0].join(''), BOLD + 'background-color:#47D45A;', 6), txt: [s.top[0].join(''), '', '', '', '', ''] });
    rows.push({ html: td(s.top[1].join(''), BOLD + 'background-color:#FFFF00;', 6), txt: [s.top[1].join(''), '', '', '', '', ''] });
    rows.push({ html: s.head.map(h => td(h, BOLD, 1)).join(''), txt: s.head });
    s.rows.forEach(r => {
      const f = r.map((v, i) => fmt(v, i));
      rows.push({ html: f.map(v => td(v, '', 1)).join(''), txt: f });
    });
    const t = s.total.map((v, i) => fmt(v, i));
    rows.push({ html: td('TOTAL', BOLD, 3) + td(t[3], BOLD, 1) + td(t[4], BOLD, 1) + td(t[5], BOLD, 1), txt: ['TOTAL', '', '', t[3], t[4], t[5]] });
    return { cols: 6, widths: fitWidths([s.head, ...s.rows.map(r => r.map((v, i) => fmt(v, i))), t], 0), rows };
  }
  function hmSideUpload() {
    const u = buildUpload(HM.groups, hid('hmPurity').value.trim());
    const BASE = 'height:15pt;text-align:center;vertical-align:middle;white-space:nowrap;';
    const fmt = (v, i) => i === 2 ? Number(v).toFixed(3) : String(v);
    const rows = [{ html: u.head.map(h => `<td style="${BASE}font-weight:bold;">${esc2(h)}</td>`).join(''), txt: u.head }];
    u.rows.forEach(r => {
      const f = r.map((v, i) => fmt(v, i));
      rows.push({ html: f.map(v => `<td style="${BASE}">${esc2(v)}</td>`).join(''), txt: f });
    });
    return { cols: 5, widths: fitWidths([u.head, ...u.rows.map(r => r.map((v, i) => fmt(v, i)))], 0), rows };
  }
  function hmCompose(sides) {
    const n = Math.max(...sides.map(x => x.rows.length));
    const spacer = '<td style="height:15pt;width:12pt;">&nbsp;</td>';
    const emptyHtml = cols => Array.from({ length: cols }, () => '<td style="height:15pt;">&nbsp;</td>').join('');
    const htmlRows = [], lines = [];
    for (let i = 0; i < n; i++) {
      const parts = sides.map(x => x.rows[i] || { html: emptyHtml(x.cols), txt: Array(x.cols).fill('') });
      htmlRows.push(`<tr height="20" style="height:15pt;mso-height-source:userset;">${parts.map(p => p.html).join(spacer)}</tr>`);
      const cells = [];
      parts.forEach((p, k) => { cells.push(...p.txt); if (k < parts.length - 1) cells.push(''); });
      lines.push(cells.join('\t'));
    }
    const pt = sides.flatMap((x, k) => k < sides.length - 1 ? [...x.widths, 12] : x.widths);
    return {
      html: '<table style="border-collapse:collapse;font-family:Calibri,Arial,sans-serif;font-size:11pt;">' + colsHTML(pt) + htmlRows.join('') + '</table>',
      text: lines.join('\n')
    };
  }
  document.addEventListener('click', ev => {
    const b = ev.target && ev.target.closest ? ev.target.closest('[data-hm-copy="records"]') : null;
    if (!b) return;
    ev.stopImmediatePropagation(); ev.preventDefault();
    if (!HM.groups.length) { hmToast('Load details first', 'error'); return; }
    const sides = [hmSideRecords(), hmSideSummary()];
    if (uploadEnabled()) sides.push(hmSideUpload());
    const out = hmCompose(sides);
    copyRich(out.html, out.text).then(
      () => hmToast('Records, summary and upload copied. Paste into Excel.', 'ok'),
      () => hmToast('Copy was blocked by the browser. Select the table and copy manually.', 'error'));
  }, true);


})();
