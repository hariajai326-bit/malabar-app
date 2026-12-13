/* Added effects only: party popper from all four screen edges, and the red-curtain
   "Grand Opening" reveal on app open and after login. No app functions are changed. */
(function () {
  if (window.__ppInit) return;
  window.__ppInit = true;
  const reduce = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = ['#f5c14b', '#b8860b', '#e11d48', '#2563eb', '#16a34a', '#9333ea', '#f97316', '#ffffff', '#fde68a'];

  /* ---------- Party popper: bursts in from top, bottom, left and right edges ---------- */
  function popperFromEdges() {
    if (reduce()) return;
    const cv = document.createElement('canvas');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000;';
    cv.width = window.innerWidth; cv.height = window.innerHeight;
    document.body.appendChild(cv);
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height, parts = [];
    for (let i = 0; i < 200; i++) {
      const side = i % 4;                       // 0 top, 1 right, 2 bottom, 3 left
      let x, y, vx, vy;
      if (side === 0) { x = Math.random() * W; y = -10; vx = (Math.random() - 0.5) * 6; vy = 2 + Math.random() * 6; }
      else if (side === 1) { x = W + 10; y = Math.random() * H; vx = -(2 + Math.random() * 6); vy = (Math.random() - 0.5) * 6; }
      else if (side === 2) { x = Math.random() * W; y = H + 10; vx = (Math.random() - 0.5) * 6; vy = -(2 + Math.random() * 7); }
      else { x = -10; y = Math.random() * H; vx = 2 + Math.random() * 6; vy = (Math.random() - 0.5) * 6; }
      parts.push({ x, y, vx, vy, w: 5 + Math.random() * 5, h: 8 + Math.random() * 6,
        r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35,
        c: COLORS[i % COLORS.length], life: 1 });
    }
    let t = 0;
    (function frame() {
      ctx.clearRect(0, 0, W, H);
      parts.forEach(p => {
        p.vy += 0.16; p.vx *= 0.985; p.vy *= 0.985;
        p.x += p.vx; p.y += p.vy; p.r += p.vr;
        p.life -= 0.0075;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      t++;
      if (t < 190) requestAnimationFrame(frame); else cv.remove();
    })();
  }

  const TRIGGER = /generat|copy|barcode|label|regenerat|confirm|apply|bulk|sample data|export|excel/i;
  const SKIP = /print|cancel|close|clear|reset|delete|remove|logout/i;
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('button, a, [role="button"], .btn, input[type="button"], input[type="submit"]');
    if (!el || el.disabled) return;
    const text = ((el.innerText || el.value || el.getAttribute('aria-label') || '') + ' ' + (el.id || '') + ' ' + (el.getAttribute('onclick') || '')).trim();
    if (!TRIGGER.test(text) || SKIP.test(text)) return;
    popperFromEdges();
  }, true);

  /* ---------- Red-curtain opening (matches the uploaded "Grand Opening" design) ---------- */
  const CSS = `
    .pp-curt{position:fixed;inset:0;z-index:2147483500;pointer-events:none;overflow:hidden;background:radial-gradient(ellipse at 50% 40%,#ffffff 0%,#f1ece4 55%,#d9d2c6 100%);}
    .pp-panel{position:absolute;top:-2%;bottom:-2%;width:53%;transition:transform 1.5s cubic-bezier(.65,0,.25,1);
      background:repeating-linear-gradient(90deg,rgba(60,0,6,.42) 0 11px,rgba(255,200,200,.10) 11px 19px,rgba(0,0,0,0) 19px 34px),
                 linear-gradient(90deg,#4a0006 0%,#a10c1a 22%,#e0202e 46%,#b1111f 70%,#5c0008 100%);
      box-shadow:inset 0 0 70px rgba(0,0,0,.5),0 0 40px rgba(0,0,0,.35);}
    .pp-left{left:0;border-right:3px solid #d4a017;}
    .pp-right{right:0;border-left:3px solid #d4a017;}
    .pp-left::before,.pp-right::before{content:"";position:absolute;top:0;bottom:0;width:26px;background:linear-gradient(90deg,rgba(0,0,0,.35),rgba(255,255,255,.12),rgba(0,0,0,.35));}
    .pp-left::before{right:0}.pp-right::before{left:0}
    .pp-tie{position:absolute;top:44%;width:44%;height:22px;border-radius:12px;transform:rotate(-8deg);
      background:linear-gradient(90deg,#8a5a00,#f7d46a 35%,#fff4b8 50%,#d4a017 70%,#8a5a00);box-shadow:0 6px 14px rgba(0,0,0,.35);}
    .pp-left .pp-tie{right:-30%}
    .pp-right .pp-tie{left:-30%;transform:rotate(8deg)}
    .pp-left.open{transform:translateX(-104%)}
    .pp-right.open{transform:translateX(104%)}
    .pp-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:22px 38px 20px;background:#fffdf7;border:1px solid #d4a017;border-radius:6px;text-align:center;
      box-shadow:0 14px 40px rgba(0,0,0,.25);transition:opacity .45s ease,transform .6s cubic-bezier(.2,.9,.3,1.2);opacity:0;}
    .pp-card.show{opacity:1;}
    .pp-card.hide{opacity:0;transform:translate(-50%,-56%) scale(.96);}
    .pp-orn{color:#b8860b;font-size:15px;letter-spacing:.3em;font-family:Georgia,serif;}
    .pp-title{margin:6px 0 4px;font-family:Georgia,'Times New Roman',serif;font-size:clamp(20px,3.6vw,34px);font-weight:700;letter-spacing:.14em;color:#8a5a00;text-transform:uppercase;}
    .pp-sub{font-family:Georgia,serif;font-size:11px;letter-spacing:.22em;color:#6b5a3a;text-transform:uppercase;}
    @media (prefers-reduced-motion:reduce){.pp-panel{transition:none;}}`;
  const st = document.createElement('style');
  st.textContent = CSS;
  document.head.appendChild(st);

  let running = false;
  function playCurtain() {
    if (running || reduce()) return;
    running = true;
    const wrap = document.createElement('div');
    wrap.className = 'pp-curt';
    wrap.innerHTML = `
      <div class="pp-panel pp-left"><div class="pp-tie"></div></div>
      <div class="pp-panel pp-right"><div class="pp-tie"></div></div>
      <div class="pp-card"><div class="pp-orn">&#10022; &#10022; &#10022;</div>
        <div class="😊pp-title">Welcom To Malabr😊</div>
        <div class="pp-sub">Welcome</div></div>`;
    document.body.appendChild(wrap);
    const card = wrap.querySelector('.pp-card');
    requestAnimationFrame(() => card.classList.add('show'));
    setTimeout(() => {
      card.classList.add('hide');
      wrap.querySelectorAll('.pp-panel').forEach(pn => pn.classList.add('open'));
      setTimeout(popperFromEdges, 350);
    }, 1100);
    setTimeout(() => { wrap.remove(); running = false; }, 2900);
  }

  /* Curtain plays after sign-in only (not on app open) */

  /* After sign-in: the login screen hides, so play the curtain then */
  const lo = document.getElementById('loginOverlay');
  if (lo) {
    let wasShown = lo.style.display !== 'none';
    new MutationObserver(() => {
      const shown = lo.style.display !== 'none';
      if (wasShown && !shown) playCurtain();
      wasShown = shown;
    }).observe(lo, { attributes: true, attributeFilter: ['style'] });
  }
})();
