/* Malabar Manual Records:
   - "Copy for Excel" on the output copies the product-wise records AND the summary together.
   - "Copy to Excel" on the summary copies the summary only (borders on summary cells only).
   Listeners only: the existing copy functions are not changed. */
(function () {
  const MTS_TITLE = 'SURABI-QUALITY HMC-22KT';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toastMsg = (m, k) => { if (typeof window.islandToast === 'function') window.islandToast(m, k); };
  const reqNoVal = () => (document.getElementById('mtsReqNo') || { value: '' }).value.trim();

  const REC_HEAD = ['GC', 'PRODUCT', 'CODE', 'DESIGN', 'SoRb', 'TagId', 'Gwt', 'Lwt'];
  const SUM_HEAD = ['S.NO', 'PRODUCT', 'CODE', 'QTY', 'WEIGHT'];

  function recRows() {
    return (window.mtsManualOutputRows || []).map(r =>
      (r.PRODUCT === '' && r.CODE === '') ? null
        : [r.GC, r.PRODUCT, r.CODE, r.DESIGN, r.SoRb, r.TagId, r.Gwt, r.Lwt]);
  }
  function sumRows() {
    return (window.mtsSummaryRows || []).map(r => [
      r['S.NO'], r.Product, r.Code, r.Qty, Number(r.Weight).toFixed(3)
    ]);
  }
  function fitPt(rows) {
    const n = 8, chars = Array(n).fill(0);
    rows.forEach(r => { if (!r) return; r.forEach((v, i) => { if (i < n) chars[i] = Math.max(chars[i], String(v == null ? '' : v).length); }); });
    return chars.map(c => Math.max(40, Math.ceil((c * 7 + 14) * 0.75)));
  }

  /* Manual Records copy: product-wise records | summary | Malabar uploading, side by side, same top row. */
  const UP_HEAD = ['Item Category *', 'Quantity*', 'Item Category Weight  (Gms)*', 'Declared Purity *', 'Tag Id*'];
  function upRows() {
    return (window.mtsUploadRows || []).map(r => [
      r['Item Category'], r['Quantity'], r['Item Category Weight (Gms)'], r['Declared Purity'], r['Tag Id']
    ]);
  }
  function sideRecords() {
    const CEN = 'text-align:center;vertical-align:middle;white-space:nowrap;height:15pt;';
    const rows = [{ html: REC_HEAD.map(h => `<td style="${CEN}font-weight:bold;">${esc(h)}</td>`).join(''), txt: REC_HEAD }];
    recRows().forEach(r => {
      if (r === null) rows.push({ html: Array.from({ length: 8 }, () => `<td style="height:15pt;">&nbsp;</td>`).join(''), txt: Array(8).fill('') });
      else rows.push({ html: r.map(v => `<td style="${CEN}">${v === '' || v == null ? '&nbsp;' : esc(v)}</td>`).join(''), txt: r });
    });
    return { cols: 8, widths: fitPt([REC_HEAD, ...recRows().filter(Boolean)]), rows };
  }
  function sideSummary() {
    const B = 'border:0.5pt solid #000000;text-align:center;vertical-align:middle;white-space:nowrap;height:15pt;';
    const BOLD = 'font-weight:bold;';
    const td = (v, extra, span) => `<td${span > 1 ? ` colspan="${span}"` : ''} style="${B}${extra}">${v === '' || v == null ? '&nbsp;' : esc(v)}</td>`;
    const sums = sumRows();
    const rows = [];
    rows.push({ html: td('REQ NO - ' + reqNoVal(), BOLD + 'background-color:#47D45A;', 5), txt: ['REQ NO - ' + reqNoVal(), '', '', '', ''] });
    rows.push({ html: td(MTS_TITLE, BOLD + 'background-color:#FFFF00;', 5), txt: [MTS_TITLE, '', '', '', ''] });
    rows.push({ html: SUM_HEAD.map(h => td(h, BOLD, 1)).join(''), txt: SUM_HEAD });
    sums.forEach((r, idx) => {
      if (idx === sums.length - 1 && r[1] === 'TOTAL') rows.push({ html: td('TOTAL', BOLD, 3) + td(r[3], BOLD, 1) + td(r[4], BOLD, 1), txt: ['TOTAL', '', '', r[3], r[4]] });
      else rows.push({ html: r.map(v => td(v, '', 1)).join(''), txt: r });
    });
    return { cols: 5, widths: fitPt([SUM_HEAD, ...sums]).slice(0, 5), rows };
  }
  function sideUpload() {
    const CEN = 'text-align:center;vertical-align:middle;white-space:nowrap;height:15pt;';
    const rows = [{ html: UP_HEAD.map(h => `<td style="${CEN}font-weight:bold;">${esc(h)}</td>`).join(''), txt: UP_HEAD }];
    upRows().forEach(r => rows.push({ html: r.map(v => `<td style="${CEN}">${v === '' || v == null ? '&nbsp;' : esc(v)}</td>`).join(''), txt: r }));
    const all = [UP_HEAD, ...upRows()];
    const n = 5, chars = Array(n).fill(0);
    all.forEach(r => r.forEach((v, i) => { chars[i] = Math.max(chars[i], String(v == null ? '' : v).length); }));
    return { cols: 5, widths: chars.map(c => Math.max(40, Math.ceil((c * 7 + 14) * 0.75))), rows };
  }
  function composeSides(sides) {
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
    const cols = '<colgroup>' + pt.map(p => `<col width="${Math.round(p * 4 / 3)}" style="width:${p}pt;">`).join('') + '</colgroup>';
    return {
      html: '<table style="border-collapse:collapse;font-family:Calibri,Arial,sans-serif;font-size:11pt;">' + cols + htmlRows.join('') + '</table>',
      text: lines.join('\n')
    };
  }
  function combinedHTML() { return composeSides(manualSides()).html; }
  function combinedText() { return composeSides(manualSides()).text; }
  function manualSides() {
    const sides = [sideRecords(), sideSummary()];
    if (upRows().length) sides.push(sideUpload());
    return sides;
  }

  function summaryOnlyHTML() {
    const s = { reqNo: reqNoVal(), head: SUM_HEAD, body: sumRows() };
    const BASE = 'border:0.5pt solid #000000;height:15pt;text-align:center;vertical-align:middle;white-space:nowrap;';
    const BOLD = 'font-weight:bold;';
    const td = (v, extra, span) => `<td${span > 1 ? ` colspan="${span}"` : ''} style="${BASE}${extra}">${v === '' || v == null ? '&nbsp;' : esc(v)}</td>`;
    const tr = inner => `<tr height="20" style="height:15pt;mso-height-source:userset;">${inner}</tr>`;
    const out = [];
    out.push(tr(td('REQ NO - ' + s.reqNo, BOLD + 'background-color:#47D45A;', 5)));
    out.push(tr(td(MTS_TITLE, BOLD + 'background-color:#FFFF00;', 5)));
    out.push(tr(s.head.map(h => td(h, BOLD, 1)).join('')));
    s.body.forEach((r, idx) => {
      if (idx === s.body.length - 1 && r[1] === 'TOTAL') out.push(tr(td('TOTAL', BOLD, 3) + td(r[3], BOLD, 1) + td(r[4], BOLD, 1)));
      else out.push(tr(r.map(v => td(v, '', 1)).join('')));
    });
    const pt = fitPt([s.head, ...s.body]);
    const cols = '<colgroup>' + pt.map(p => `<col width="${Math.round(p * 4 / 3)}" style="width:${p}pt;">`).join('') + '</colgroup>';
    return '<table style="border-collapse:collapse;font-family:Calibri,Arial,sans-serif;font-size:11pt;">' + cols + out.join('') + '</table>';
  }
  function summaryOnlyText() {
    const lines = ['REQ NO - ' + reqNoVal(), MTS_TITLE, SUM_HEAD.join('\t')];
    sumRows().forEach(r => lines.push(r.join('\t')));
    return lines.join('\n');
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
      else {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        let ok2 = false;
        try { ok2 = document.execCommand('copy'); } catch (e) { ok2 = false; }
        ta.remove();
        ok2 ? resolve() : reject(new Error('copy blocked'));
      }
    });
  }

  document.addEventListener('click', ev => {
    const b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
    if (!b) return;
    const oc = b.getAttribute('onclick') || '';
    const isOutput = oc.includes('mtsManualOutputRows');
    const isSummary = oc.includes('mtsSummaryRows');
    if (!isOutput && !isSummary) return;
    ev.stopPropagation();   /* the existing plain-text copy is not run for these buttons */
    ev.preventDefault();
    if (isOutput) {
      if (!(window.mtsManualOutputRows || []).length) { toastMsg('Nothing to copy yet.', 'error'); return; }
      /* the Malabar Uploading tab is hidden, so build its rows here (same existing function the tab uses) */
      if (typeof window.mtsRenderUploadPanel === 'function' && (window.mtsFinalRecords || []).length) {
        try { window.mtsRenderUploadPanel(); } catch (e) { /* keep copying the records and summary */ }
      }
      copyRich(combinedHTML(), combinedText()).then(
        () => toastMsg('Records and summary copied. Paste into Excel.', 'success'),
        () => toastMsg('Copy was blocked by the browser. Select the table and copy manually.', 'error'));
    } else {
      if (!(window.mtsSummaryRows || []).length) { toastMsg('Nothing to copy yet.', 'error'); return; }
      copyRich(summaryOnlyHTML(), summaryOnlyText()).then(
        () => toastMsg('Summary copied. Paste into Excel.', 'success'),
        () => toastMsg('Copy was blocked by the browser. Select the table and copy manually.', 'error'));
    }
  }, true);
})();
