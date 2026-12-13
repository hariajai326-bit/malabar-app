    /* Search box for Manual Records (after Generate) and Barcode Printing - hides rows on screen only;
       Copy / Excel / TSV / Print / Labels still use the full data. */
    (function () {
        function attach(tableId, tbodyId, fields) {
            const table = document.getElementById(tableId), tbody = document.getElementById(tbodyId);
            if (!table || !tbody || table.dataset.searchReady) return;
            const holder = table.closest('.table-container'); if (!holder) return;
            table.dataset.searchReady = '1';
            const bar = document.createElement('div'); bar.className = 'mts-tsearch';
            bar.innerHTML = '<input type="text" placeholder="Search ' + fields.join(', ') + '..." autocomplete="off" />' +
                '<select><option value="-1">All fields</option>' + fields.map((f, i) => '<option value="' + i + '">' + f + '</option>').join('') + '</select>' +
                '<button type="button" class="btn-30 btn-30-outline btn-30-sm">Clear</button>' +
                '<span class="mts-tsearch-count"></span>';
            holder.insertAdjacentElement('beforebegin', bar);
            const inp = bar.querySelector('input'), sel = bar.querySelector('select'), cnt = bar.querySelector('.mts-tsearch-count');
            function apply() {
                const terms = inp.value.toLowerCase().split(/\s+/).filter(Boolean), col = parseInt(sel.value, 10);
                let shown = 0, total = 0;
                Array.from(tbody.rows).forEach(tr => {
                    if (tr.cells.length < fields.length) { tr.classList.toggle('mts-filtered-out', terms.length > 0); return; }   /* spacer rows */
                    total++;
                    const hay = (col < 0 ? Array.from(tr.cells).map(c => c.textContent).join(' ') : (tr.cells[col] ? tr.cells[col].textContent : '')).toLowerCase();
                    const ok = terms.every(t => hay.indexOf(t) !== -1);
                    tr.classList.toggle('mts-filtered-out', !ok);
                    if (ok) shown++;
                });
                cnt.textContent = terms.length ? (shown + ' of ' + total + ' rows') : (total ? total + ' rows' : '');
            }
            inp.addEventListener('input', apply); sel.addEventListener('change', apply);
            bar.querySelector('button').addEventListener('click', () => { inp.value = ''; sel.value = '-1'; apply(); inp.focus(); });
            new MutationObserver(apply).observe(tbody, { childList: true });
            apply();
        }
        attach('mtsManualOutputTable', 'mtsManualOutputBody', ['GC', 'Product', 'Code', 'Design', 'SoRb', 'TagId', 'Gwt', 'Lwt']);
        attach('mtsBarcodeTable', 'mtsBarcodeBody', ['Code', 'DNo', 'SoRb', 'TagId', 'Gwt', 'Lwt']);
    })();
