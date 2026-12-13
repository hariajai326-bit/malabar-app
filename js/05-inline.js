    /* ═══ DETAIL VIEW — Manual Records & Barcode Printing: move fields, filter, pivot, save templates, print/Excel.
           Manual Entry: "Check Product TagIDs" button. Existing functions are wrapped, not rewritten. ═══ */
    (function () {
        const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        const num = v => { const n = parseFloat(v); return isNaN(n) ? 0 : n; };
        const upper = v => String(v || '').toUpperCase();
        const typeOf = (c, s) => { try { return upper(getBarcodeType(c, s)); } catch (e) { return ''; } };
        const tell = (msg, type) => { if (typeof toast === 'function') toast(msg, type); };

        function printHtml(title, inner) {
            let area = document.getElementById('dtvPrintArea');
            if (!area) { area = document.createElement('div'); area.id = 'dtvPrintArea'; area.setAttribute('aria-hidden', 'true'); document.body.appendChild(area); }
            area.innerHTML = '<h1>Malabar Barcode Printing System</h1><h2>' + esc(title) + '</h2>' + inner.replace(/<i [^>]*><\/i>/g, '');
            document.documentElement.classList.add('dtv-print-mode');
            const done = () => { document.documentElement.classList.remove('dtv-print-mode'); window.removeEventListener('afterprint', done); };
            window.addEventListener('afterprint', done);
            setTimeout(() => window.print(), 50);
        }
        function storeGet(k) { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
        function storeSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
        function csvDownload(name, head, rows) {
            const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
            const text = [head.map(q).join(',')].concat(rows.map(r => r.map(q).join(','))).join('\r\n');
            const url = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' }));
            const a = document.createElement('a'); a.href = url; a.download = name + '.csv'; document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 2000);
        }

        /* ── Reusable detail / pivot view ── */
        function createView(host, cfg) {
            const F = {}; cfg.fields.forEach(f => { F[f.k] = f; });
            const st = { mode: 'detail', order: cfg.fields.map(f => f.k), hidden: [], filters: [], search: '', rows: [cfg.defRow || cfg.fields[0].k], col: '', val: 'count' };
            const tplKey = 'dtv_tpl_' + cfg.key;
            host.innerHTML =
              '<div class="dtv">' +
                '<div class="dtv-head"><span class="dtv-title"><i class="fa fa-table"></i> ' + esc(cfg.title) + '</span>' +
                  '' +
                  '<input type="text" class="dtv-search" placeholder="Search…" />' +
                  '<button type="button" class="dtv-btn dtv-csv">Excel</button>' +
                  '<button type="button" class="dtv-btn dtv-print">Print</button>' +
                '</div>' +
                '<div class="dtv-lbl">Fields — drag to move · tick to show / hide</div>' +
                '<div class="dtv-fields"></div>' +
                '<div class="dtv-filters"><select class="dtv-ff"></select><select class="dtv-fv"></select>' +
                  '<button type="button" class="dtv-btn dtv-addf">Add filter</button><span class="dtv-fchips"></span>' +
                  '<button type="button" class="dtv-btn dtv-clearf">Clear filters</button></div>' +
                '<div class="dtv-tpl"><input type="text" class="dtv-tname" placeholder="Template name" />' +
                  '<button type="button" class="dtv-btn dtv-save">Save template</button>' +
                  '<select class="dtv-tsel"></select><button type="button" class="dtv-btn dtv-load">Load</button>' +
                  '<button type="button" class="dtv-btn dtv-del">Delete</button></div>' +
                '<div class="dtv-view"></div>' +
              '</div>';
            const root = host.querySelector('.dtv');
            const q = s => root.querySelector(s);

            const baseRows = () => { try { return cfg.rows() || []; } catch (e) { return []; } };
            const val = (r, key) => (r[key] == null ? '' : String(r[key]));
            const uniq = (rows, key) => { const s = new Set(); rows.forEach(r => { const v = val(r, key); if (v !== '') s.add(v); }); return [...s].sort(); };
            const visible = () => st.order.filter(x => st.hidden.indexOf(x) === -1);
            function filtered() {
                const qs = st.search.trim().toLowerCase();
                return baseRows().filter(r =>
                    st.filters.every(f => val(r, f.k) === f.v) &&
                    (!qs || cfg.fields.some(f => val(r, f.k).toLowerCase().indexOf(qs) !== -1)));
            }

            function renderChips() {
                q('.dtv-fields').innerHTML = st.order.map(x =>
                    '<span class="dtv-chip" draggable="true" data-k="' + x + '"><i class="fa fa-arrows"></i>' +
                    '<label><input type="checkbox" data-k="' + x + '"' + (st.hidden.indexOf(x) === -1 ? ' checked' : '') + '> ' + esc(F[x].l) + '</label></span>').join('');
            }
            function fillFV() {
                const key = q('.dtv-ff').value;
                q('.dtv-fv').innerHTML = '<option value="">— value —</option>' + uniq(baseRows(), key).map(v => '<option value="' + esc(v) + '">' + esc(v) + '</option>').join('');
            }
            function renderDetail(rows) {
                const keys = visible();
                if (!keys.length) return '<div class="dtv-empty">Tick at least one field.</div>';
                if (!rows.length) return '<div class="dtv-empty">No rows match.</div>';
                const head = '<th class="dtv-no">#</th>' + keys.map(x => '<th draggable="true" data-k="' + x + '" title="Drag to move">' + esc(F[x].l) + ' <i class="fa fa-arrows"></i></th>').join('');
                const body = rows.map((r, i) => '<tr><td class="dtv-no">' + (i + 1) + '</td>' +
                    keys.map(x => '<td>' + esc(F[x].n ? num(r[x]).toFixed(3) : val(r, x)) + '</td>').join('') + '</tr>').join('');
                const tg = rows.reduce((s, r) => s + num(r.gwt), 0), tl = rows.reduce((s, r) => s + num(r.lwt), 0);
                const foot = '<tr class="dtv-tot"><td></td>' + keys.map((x, i) => '<td>' +
                    (x === 'gwt' ? tg.toFixed(3) : x === 'lwt' ? tl.toFixed(3) : (i === 0 ? 'Rows: ' + rows.length : '')) + '</td>').join('') + '</tr>';
                return '<div class="dtv-tablewrap"><table class="dtv-table"><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody><tfoot>' + foot + '</tfoot></table></div>';
            }
            function render() {
                renderChips();
                q('.dtv-fchips').innerHTML = st.filters.map((f, i) => '<span class="dtv-fchip" data-i="' + i + '" title="Click to remove">' + esc(F[f.k].l) + ': <b>' + esc(f.v) + '</b> &times;</span>').join('');
                const rows = filtered();
                q('.dtv-view').innerHTML = renderDetail(rows);
            }
            function refresh() { fillFV(); render(); }

            /* templates */
            const allTpls = () => storeGet(tplKey);
            function refreshTplSel(keep) {
                q('.dtv-tsel').innerHTML = '<option value="">— saved templates —</option>' + Object.keys(allTpls()).map(n => '<option value="' + esc(n) + '">' + esc(n) + '</option>').join('');
                if (keep) q('.dtv-tsel').value = keep;
            }
            function saveTpl() {
                const name = q('.dtv-tname').value.trim();
                if (!name) { tell('Type a template name first.', 'error'); return; }
                const t = allTpls();
                t[name] = { order: st.order.slice(), hidden: st.hidden.slice(), filters: st.filters.slice(), search: st.search };
                storeSet(tplKey, t); refreshTplSel(name);
                tell('Template "' + name + '" saved', 'success');
            }
            function loadTpl() {
                const name = q('.dtv-tsel').value;
                const tp = name ? allTpls()[name] : null;
                if (!tp) { tell('Choose a saved template first.', 'error'); return; }
                const ord = (tp.order || []).filter(x => F[x]);
                st.order = ord.concat(cfg.fields.map(f => f.k).filter(x => ord.indexOf(x) === -1));
                st.hidden = (tp.hidden || []).filter(x => F[x]);
                st.filters = (tp.filters || []).filter(f => F[f.k]);
                st.search = tp.search || ''; q('.dtv-search').value = st.search;
                q('.dtv-tname').value = name;
                fillFV(); render();
                tell('Template "' + name + '" loaded', 'success');
            }
            function delTpl() {
                const name = q('.dtv-tsel').value; if (!name) { tell('Choose a saved template first.', 'error'); return; }
                if (!confirm('Delete template "' + name + '"?')) return;
                const t = allTpls(); delete t[name]; storeSet(tplKey, t); refreshTplSel();
                tell('Template deleted', 'success');
            }
            function exportCsv() {
                const tbl = root.querySelector('.dtv-view table');
                if (!tbl) { tell('Nothing to download.', 'error'); return; }
                const all = [...tbl.querySelectorAll('tr')].map(tr => [...tr.children].map(c => c.textContent.replace(/\s+/g, ' ').trim()));
                const head = all.shift();
                csvDownload(cfg.key + '_' + st.mode, head, all);
            }

            /* selects */
            q('.dtv-ff').innerHTML = cfg.fields.map(f => '<option value="' + f.k + '">' + esc(f.l) + '</option>').join('');

            /* events */
            root.addEventListener('click', e => {
                const t = e.target;
                if (t.closest('.dtv-addf')) {
                    const key = q('.dtv-ff').value, v = q('.dtv-fv').value;
                    if (!v) { tell('Choose a value to filter.', 'error'); return; }
                    if (!st.filters.some(f => f.k === key && f.v === v)) st.filters.push({ k: key, v: v });
                    render(); return;
                }
                const fc = t.closest('.dtv-fchip'); if (fc) { st.filters.splice(+fc.dataset.i, 1); render(); return; }
                if (t.closest('.dtv-clearf')) { st.filters = []; render(); return; }
                if (t.closest('.dtv-save')) { saveTpl(); return; }
                if (t.closest('.dtv-load')) { loadTpl(); return; }
                if (t.closest('.dtv-del')) { delTpl(); return; }
                if (t.closest('.dtv-print')) { printHtml(cfg.title, root.querySelector('.dtv-view').innerHTML); return; }
                if (t.closest('.dtv-csv')) { exportCsv(); return; }
            });
            root.addEventListener('change', e => {
                const t = e.target;
                if (t.matches('.dtv-fields input[type="checkbox"]')) {
                    const key = t.dataset.k;
                    st.hidden = t.checked ? st.hidden.filter(x => x !== key) : st.hidden.concat(key);
                    render(); return;
                }
                if (t.classList.contains('dtv-ff')) { fillFV(); return; }
                render();
            });
            root.addEventListener('input', e => { if (e.target.classList.contains('dtv-search')) { st.search = e.target.value; render(); } });

            /* moving fields: drag a chip or a column heading onto another one */
            let dragKey = null;
            root.addEventListener('dragstart', e => {
                const el = e.target.closest('[draggable="true"][data-k]'); if (!el) return;
                dragKey = el.dataset.k;
                if (e.dataTransfer) { try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragKey); } catch (_) {} }
            });
            root.addEventListener('dragover', e => { if (dragKey && e.target.closest('[draggable="true"][data-k]')) e.preventDefault(); });
            root.addEventListener('dragend', () => { dragKey = null; });
            root.addEventListener('drop', e => {
                const el = e.target.closest('[draggable="true"][data-k]'); if (!el || !dragKey) return;
                e.preventDefault();
                const to = el.dataset.k; if (to === dragKey) { dragKey = null; return; }
                const order = st.order.filter(x => x !== dragKey);
                order.splice(order.indexOf(to), 0, dragKey);
                st.order = order; dragKey = null; render();
            });

            refreshTplSel();
            fillFV();
            render();
            return { refresh, render, state: st };
        }

        /* ── Hosts: Manual Records (after the output table) and Barcode Printing ── */
        const MANUAL_FIELDS = [
            { k: 'product', l: 'Product' }, { k: 'gc', l: 'GC' }, { k: 'code', l: 'Code' }, { k: 'design', l: 'Design' },
            { k: 'sorb', l: 'SoRb' }, { k: 'tagid', l: 'TagId' }, { k: 'gwt', l: 'Gwt', n: 1 }, { k: 'lwt', l: 'Lwt', n: 1 }, { k: 'type', l: 'Type' }
        ];
        const BARCODE_FIELDS = [
            { k: 'code', l: 'Code' }, { k: 'dno', l: 'DNo' }, { k: 'sorb', l: 'SoRb' }, { k: 'tagid', l: 'TagId' },
            { k: 'gwt', l: 'Gwt', n: 1 }, { k: 'lwt', l: 'Lwt', n: 1 }, { k: 'type', l: 'Type' }
        ];
        let manualView = null, barcodeView = null;

        function mountViews() {
            const outSec = document.getElementById('mtsManualOutputSection');
            if (outSec && !document.getElementById('dtvManualHost')) {
                const h = document.createElement('div'); h.id = 'dtvManualHost'; h.className = 'dtv-host'; h.style.display = 'none';
                outSec.insertAdjacentElement('afterend', h);
                manualView = createView(h, {
                    key: 'manual-records', title: 'Manual Records — Details', fields: MANUAL_FIELDS, defRow: 'product',
                    rows: () => (window.mtsFinalRecords || []).map(r => ({
                        product: r.product || '', gc: r.gc || '', code: r.code || '', design: r.design || '', sorb: r.sorb || '',
                        tagid: r.tagid || '', gwt: num(r.gwt).toFixed(3), lwt: num(r.lwt).toFixed(3), type: typeOf(r.code, r.sorb)
                    }))
                });
            }
            const bc = document.getElementById('mtsBarcodeContent');
            if (bc && !document.getElementById('dtvBarcodeHost')) {
                const h = document.createElement('div'); h.id = 'dtvBarcodeHost'; h.className = 'dtv-host';
                bc.appendChild(h);
                barcodeView = createView(h, {
                    key: 'barcode-printing', title: 'Barcode Printing — Details', fields: BARCODE_FIELDS, defRow: 'code',
                    rows: () => (window.mtsBarcodeRows || []).map(r => ({
                        code: r.Code || '', dno: r.DNo || '', sorb: r.SoRb || '', tagid: r.TagId || '',
                        gwt: num(r.Gwt).toFixed(3), lwt: num(r.Lwt).toFixed(3), type: typeOf(r.Code, r.SoRb)
                    }))
                });
            }
        }
        function refreshViews() {
            mountViews();
            const hm = document.getElementById('dtvManualHost');
            if (hm && manualView) { hm.style.display = (window.mtsFinalRecords || []).length ? 'block' : 'none'; manualView.refresh(); }
            if (barcodeView) barcodeView.refresh();
        }

        /* Wrap existing functions (the originals still do all their work) */
        const _build = window.mtsManualBuildOutput;
        if (typeof _build === 'function') window.mtsManualBuildOutput = function () { const r = _build.apply(this, arguments); refreshViews(); return r; };
        const _switch = window.switchTab;
        if (typeof _switch === 'function') window.switchTab = function (tab) {
            const r = _switch.apply(this, arguments);
            if (tab === 'mts-manual' || tab === 'mts-barcode') refreshViews();
            return r;
        };

        /* ── Manual Entry: "Check Product TagIDs" ── */
        function checkProductTagIds(auto) {
            if (!window.mtsTagBlocks || !window.mtsTagBlocks.length) { tell('Upload the Tag ID Excel first.', 'error'); return; }
            const recs = (window.mtsRawRows && window.mtsRawRows.length) ? window.mtsRawRows : (window.mtsFinalRecords || []);
            if (!recs.length) { tell('Parse the data in Manual Records first.', 'error'); return; }
            /* Tag IDs come from the Step 2 boxes (filled by the Excel upload) - Apply Tag IDs & Generate is NOT needed.
               Same assignment rule as Apply: one tag per row, one per pair for STUD. Nothing is changed. */
            const boxTags = {};
            document.querySelectorAll('.mts-tagid-box').forEach(bx => { boxTags[bx.dataset.group] = bx.value.split(/\r?\n/).map(l => l.trim()).filter(Boolean); });
            const assigned = new Map();
            const byGroup = {};
            recs.forEach(r => { const g = window.mtsGroupKey(r.product); (byGroup[g] = byGroup[g] || []).push(r); });
            Object.keys(byGroup).forEach(g => {
                const rs = byGroup[g].slice(); const tags = boxTags[g] || [];
                if (g === 'STUD') { for (let i = 0, t = 0; i < rs.length; i += 2, t++) { if (tags[t]) { assigned.set(rs[i], tags[t]); if (rs[i + 1]) assigned.set(rs[i + 1], tags[t]); } } }
                else rs.forEach((r, i) => { if (tags[i]) assigned.set(r, tags[i]); });
            });
            const order = [], by = {};
            recs.forEach(r => { const p = String(r.product || '').trim() || '(no product)'; if (!(p in by)) { by[p] = []; order.push(p); } by[p].push(r); });
            const rows = order.map(p => {
                const list = by[p];
                const used = []; const seen = new Set();
                list.forEach(r => { const t = String(assigned.get(r) || r.tagid || '').trim(); if (t && !seen.has(t)) { seen.add(t); used.push(t); } });
                return { name: p, qty: list.length, used: used };
            });
            if (!rows.some(r => r.used.length)) { tell('No Tag IDs found. Upload the Tag ID Excel first.', 'error'); return; }
            let tQ = 0, tT = 0;
            const body = rows.map((r, i) => {
                tQ += r.qty; tT += r.used.length;
                const range = r.used.length ? (r.used.length === 1 ? esc(r.used[0]) : esc(r.used[0]) + ' &rarr; ' + esc(r.used[r.used.length - 1])) : '—';
                return '<tr><td>' + (i + 1) + '</td><td style="text-align:left"><b>' + esc(r.name) + '</b></td><td>' + r.qty + '</td>' +
                    '<td style="text-align:left">' + range + '</td><td style="font-weight:700">' + r.used.length + '</td></tr>';
            }).join('');
            const table = '<table class="dtv-table" style="font-size:12px"><thead><tr>' +
                '<th class="dtv-no" style="width:50px">S.NO</th><th style="text-align:left">PRODUCT NAME</th><th>PRODUCT QTY</th><th style="text-align:left">TAGID RANGE (USED)</th><th>TAGID QTY</th>' +
                '</tr></thead><tbody>' + body + '</tbody><tfoot><tr class="dtv-tot"><td colspan="2" style="text-align:right">TOTAL</td><td>' + tQ + '</td><td></td><td>' + tT + '</td></tr></tfoot></table>';
            const inner = '<div style="font-size:10px;color:#777;margin-bottom:8px">' + esc(new Date().toLocaleString()) + '</div><div class="dtv-tablewrap">' + table + '</div>';
            dtvModal('Product TagIDs — Consumed', inner);
            if (auto === true) printHtml('Product TagIDs — Consumed', inner);   /* right after the Excel upload: print with no click */
        }
        window.checkProductTagIds = checkProductTagIds;
        function dtvModal(title, inner) {
            const old = document.getElementById('dtvModal'); if (old) old.remove();
            const ov = document.createElement('div'); ov.id = 'dtvModal'; ov.className = 'dtv-modal';
            ov.innerHTML = '<div class="dtv-modal-box"><div class="dtv-modal-title"><i class="fa fa-table"></i> ' + esc(title) + '</div>' +
                '<div class="dtv-modal-body">' + inner + '</div>' +
                '<div class="dtv-modal-foot"><button type="button" class="dtv-btn" data-x="close">Close</button>' +
                '<button type="button" class="dtv-btn dtv-btn-primary" data-x="print">Print</button></div></div>';
            document.body.appendChild(ov);
            ov.addEventListener('click', e => {
                if (e.target === ov) { ov.remove(); return; }
                const x = e.target.closest('[data-x]'); if (!x) return;
                if (x.dataset.x === 'close') ov.remove();
                else printHtml(title, ov.querySelector('.dtv-modal-body').innerHTML);
            });
        }

        /* Add "Check Product TagIDs" to Manual Records (Step 2 and Step 3 button rows) */
        function addCheckButtons() {
            ['mtsManualTagIdSection', 'mtsManualOutputSection'].forEach(id => {
                const sec = document.getElementById(id);
                if (!sec || sec.querySelector('.check-prod-tag-btn')) return;
                const row = sec.querySelector('.form-actions');
                if (!row) return;
                const b = document.createElement('button');
                b.type = 'button'; b.className = 'btn-30 btn-30-primary btn-30-sm check-prod-tag-btn';
                b.title = 'Product-wise Tag IDs consumed (nothing is changed)';
                b.innerHTML = '<i class="fa fa-table"></i> Check Product TagIDs';
                b.addEventListener('click', function () { checkProductTagIds(); });
                row.appendChild(b);
            });
        }
        const stale = document.getElementById('checkProdTagBtn'); if (stale) stale.remove();
        addCheckButtons();

        /* Button state: enabled only once the Tag ID Excel has been uploaded */
        function syncCheckButtons() {
            const ready = !!(window.mtsTagBlocks && window.mtsTagBlocks.length);
            document.querySelectorAll('.check-prod-tag-btn').forEach(b => {
                b.disabled = !ready; b.style.opacity = ready ? '' : '0.5'; b.style.cursor = ready ? '' : 'not-allowed';
                b.title = ready ? 'Product-wise Tag IDs consumed (nothing is changed)' : 'Upload the Tag ID Excel first';
            });
            const dz = document.getElementById('mtsTagDrop');
            if (dz) {
                dz.classList.toggle('loaded', ready);
                if (ready) dz.innerHTML = '<i class="fa fa-check-circle"></i><b>Tag ID Excel loaded</b> — drop another file to replace it<small>' + esc((window.mtsTagFileName || '')) + '</small>';
            }
        }

        /* Drag & drop / click-to-browse for the Tag ID Excel (uses the existing upload function) */
        (function wireTagDrop() {
            const dz = document.getElementById('mtsTagDrop'), inp = document.getElementById('mtsTagExcelFile');
            if (!dz || !inp) return;
            const give = file => {
                if (!file) return;
                if (!/\.(xlsx|xls)$/i.test(file.name)) { tell('Please choose an .xlsx or .xls file.', 'error'); return; }
                try { const dt = new DataTransfer(); dt.items.add(file); inp.files = dt.files; } catch (e) { tell('Drag & drop not supported here - use click to browse.', 'error'); return; }
                window.mtsTagFileName = file.name;
                if (typeof window.mtsTagExcelUpload === 'function') window.mtsTagExcelUpload(inp);
                setTimeout(syncCheckButtons, 400);
            };
            dz.addEventListener('click', () => inp.click());
            ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('drag-over'); }));
            ['dragleave', 'dragend'].forEach(ev => dz.addEventListener(ev, () => dz.classList.remove('drag-over')));
            dz.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('drag-over'); give(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]); });
            inp.addEventListener('change', () => { if (inp.files && inp.files[0]) window.mtsTagFileName = inp.files[0].name; setTimeout(syncCheckButtons, 400); });
        })();
        syncCheckButtons();
        setInterval(syncCheckButtons, 1000);
        mountViews();
        refreshViews();
    })();
