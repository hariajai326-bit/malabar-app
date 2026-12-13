    /* ═══ SECTION HELP — brief how-to inside every section page, English / தமிழ், printable per section ═══ */
     document.addEventListener('click', e => {
            const card = e.target.closest('.sh-help'); if (!card) return;
            const t = e.target;
            if (t.closest('.sh-toggle')) {
                const body = card.querySelector('.sh-body');
                body.hidden = !body.hidden;
                if (!body.hidden) fill(card);
                return;
            }
            const lb = t.closest('.sh-lang-btn');
            if (lb) { lang = lb.dataset.l; refreshAll(); return; }
            if (t.closest('.sh-print')) printSection(card);
        });

        /* Print only the chosen section's brief guide, in the language showing */
        function printSection(card) {
            const d = SH[card.dataset.sh]; const i = L();
            let area = document.getElementById('shPrintArea');
            if (!area) {
                area = document.createElement('div'); area.id = 'shPrintArea'; area.setAttribute('aria-hidden', 'true');
                document.body.appendChild(area);
            }
            area.setAttribute('lang', lang);
            area.innerHTML = '<h1>Malabar Barcode Printing System</h1><h2>' + esc(d.t[i]) + '</h2><ol>' +
                d.s.map(s => '<li>' + esc(s[i]) + '</li>').join('') + '</ol>';
            document.documentElement.classList.add('sh-print-mode');
            const done = () => { document.documentElement.classList.remove('sh-print-mode'); window.removeEventListener('afterprint', done); };
            window.addEventListener('afterprint', done);
            setTimeout(() => window.print(), 50);
        }
    })();
