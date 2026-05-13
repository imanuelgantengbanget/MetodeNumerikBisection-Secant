/* ═══════════════════════════════════════════════
   NumeriCal — script.js
   Fokus: Input → Hitung → Output
═══════════════════════════════════════════════ */

"use strict"; 

// ── STATE ──────────────────────────────────────
const state = { category: 'akar', method: 'biseksi' };

// ── MATH PARSER ────────────────────────────────
function parseExpr(expr) {
  if (!expr || !expr.trim()) throw new Error('Fungsi f(x) tidak boleh kosong');
  const safe = expr.trim()
    .replace(/\^/g, '**')
    .replace(/sin\b/g, 'Math.sin')
    .replace(/cos\b/g, 'Math.cos')
    .replace(/tan\b/g, 'Math.tan')
    .replace(/exp\b/g, 'Math.exp')
    .replace(/log10\b/g, 'Math.log10')
    .replace(/log\b/g, 'Math.log')
    .replace(/sqrt\b/g, 'Math.sqrt')
    .replace(/abs\b/g, 'Math.abs')
    .replace(/\bpi\b/g, 'Math.PI')
    .replace(/\be\b/g, 'Math.E');
  return (x) => {
    try {
      // eslint-disable-next-line no-new-func
      return Function('x', `"use strict"; return (${safe});`)(x);
    } catch {
      throw new Error(`Ekspresi tidak valid: "${expr}". Contoh yang benar: x^3 - x - 2`);
    }
  };
}

// ── METHOD METADATA ────────────────────────────
const METHODS = {
  biseksi:      { title: 'Metode Biseksi',               badge: 'Akar Persamaan',     info: 'Membagi interval [a,b] di tengah setiap iterasi. Dijamin konvergen jika f(a)·f(b) < 0. Konvergensi linier (lambat tapi stabil).' },
  secant:       { title: 'Metode Secant',                badge: 'Akar Persamaan',     info: 'Pendekatan Newton-Raphson tanpa turunan eksplisit. Menggunakan dua titik awal untuk mengestimasi gradien.' },
};

// ── INPUT RENDERING ────────────────────────────
function renderInputs(method) {
  const el = document.getElementById('inputArea');
  el.innerHTML = '';
  const map = {
    biseksi: renderBracket,
    secant: renderSecant,
  };
  if (map[method]) map[method](el, method);
}

/* helper builders */
function ig(label, id, placeholder, hint = '') {
  return `<div class="input-group">
    <label class="input-label" for="${id}">${label}${hint ? `<span class="hint">${hint}</span>` : ''}</label>
    <input class="input-field" id="${id}" placeholder="${placeholder}" autocomplete="off" spellcheck="false" />
  </div>`;
}

function renderBracket(el) {
  el.innerHTML = `
    <div class="formula-box"><span class="eq">f(x)</span> — gunakan: +  −  *  /  ^  sin  cos  tan  exp  log  sqrt  abs  pi</div>
    ${ig('Fungsi f(x)', 'fx', 'Contoh: x^3 - x - 2')}
    <div class="input-row">
      ${ig('Batas Bawah a', 'inp_a', 'Contoh: 1')}
      ${ig('Batas Atas b', 'inp_b', 'Contoh: 2')}
    </div>
    <div class="input-row">
      ${ig('Toleransi ε', 'tol', 'Contoh: 0.0001')}
      ${ig('Iterasi Maksimum', 'maxiter', 'Contoh: 50')}
    </div>`;
}

function renderSecant(el) {
  el.innerHTML = `
    ${ig('Fungsi f(x)', 'fx', 'Contoh: x^3 - x - 2')}
    <div class="input-row">
      ${ig('Titik Awal x₀', 'x0', 'Contoh: 1')}
      ${ig('Titik Awal x₁', 'x1', 'Contoh: 2')}
    </div>
    <div class="input-row">
      ${ig('Toleransi ε', 'tol', 'Contoh: 0.0001')}
      ${ig('Iterasi Maksimum', 'maxiter', 'Contoh: 50')}
    </div>`;
}

// ── EXAMPLE DATA ───────────────────────────────
const EXAMPLES = {
  biseksi:      { fx: 'x^3 - x - 2', inp_a: '1', inp_b: '2', tol: '0.0001', maxiter: '50' },
  secant:       { fx: 'x^3 - x - 2', x0: '1', x1: '2', tol: '0.0001', maxiter: '30' },
};

function loadExample() {
  const m = state.method;
  if (EXAMPLES[m]) {
    Object.entries(EXAMPLES[m]).forEach(([id, val]) => setVal(id, val));
    showToast('✅ Contoh dimuat');
    return;
  }
  showToast('Contoh belum tersedia untuk metode ini');
}

function setVal(id, val) { const el = document.getElementById(id); if (el) el.value = val; }
function getVal(id)      { return document.getElementById(id)?.value?.trim() || ''; }
function getNum(id)      { const v = parseFloat(getVal(id)); if (isNaN(v)) return null; return v; }
function getInt(id)      { const v = parseInt(getVal(id));   if (isNaN(v)) return null; return v; }

// ── FORMAT ─────────────────────────────────────
function fmt(v, prec = 8) {
  if (v === undefined || v === null) return '—';
  if (typeof v === 'string') return v;
  if (isNaN(v)) return 'NaN';
  if (!isFinite(v)) return v > 0 ? '+∞' : '−∞';
  if (v === 0) return '0';
  if (Math.abs(v) < 0.0001 || Math.abs(v) >= 1e8) return v.toExponential(6);
  return parseFloat(v.toPrecision(prec)).toString();
}

// ── COMPUTE DISPATCHER ─────────────────────────
function compute() {
  document.getElementById('resultCard').style.display = 'none';
  try {
    const m = state.method;
    const map = {
      biseksi: biseksi,
      secant: secantMethod,
    };
    if (!map[m]) throw new Error('Metode belum tersedia');
    const result = map[m]();
    renderResult(result);
  } catch (e) {
    renderError(e.message);
  }
  const card = document.getElementById('resultCard');
  card.style.display = 'block';
  setTimeout(() => card.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
}

// ════════════════════════════════════════════════
//  AKAR PERSAMAAN
// ════════════════════════════════════════════════

function biseksi() {
  const f   = parseExpr(getVal('fx'));
  let a     = getNum('inp_a'), b = getNum('inp_b');
  const tol = getNum('tol') ?? 0.0001;
  const max = getInt('maxiter') ?? 50;
  if (a === null || b === null) throw new Error('Masukkan nilai a dan b yang valid');
  if (a >= b) throw new Error('Nilai a harus lebih kecil dari b');
  const fa = f(a), fb = f(b);
  if (fa * fb > 0) throw new Error(`f(a) = ${fmt(fa)} dan f(b) = ${fmt(fb)} harus berbeda tanda`);

  const rows = [];
  let c = a;

  for (let i = 1; i <= max; i++) {
    c = (a + b) / 2;
    const fc = f(c);
    const err = (b - a) / 2;
    rows.push({ n: i, a: fmt(a), b: fmt(b), c: fmt(c), fc: fmt(fc), err: fmt(err) });
    if (Math.abs(fc) < 1e-12 || err < tol) break;
    if (f(a) * fc < 0) b = c; else a = c;
  }

  return {
    type: 'root', root: c, fc: f(c),
    iter: rows.length,
    rows,
    cols: ['n', 'a', 'b', 'c', 'f(c)', 'Error |b−a|/2'],
    keys: ['n', 'a', 'b', 'c', 'fc', 'err'],
  };
}

function secantMethod() {
  const f   = parseExpr(getVal('fx'));
  let x0    = getNum('x0'), x1 = getNum('x1');
  const tol = getNum('tol') ?? 0.0001;
  const max = getInt('maxiter') ?? 50;
  if (x0 === null || x1 === null) throw new Error('Masukkan nilai x₀ dan x₁ yang valid');

  const rows = [];

  for (let i = 1; i <= max; i++) {
    const f0 = f(x0), f1 = f(x1);
    if (Math.abs(f1 - f0) < 1e-12) throw new Error('f(x₁) − f(x₀) ≈ 0, metode tidak konvergen');
    const x2  = x1 - f1 * (x1 - x0) / (f1 - f0);
    const err = Math.abs(x2 - x1);
    rows.push({ n: i, x0: fmt(x0), x1: fmt(x1), f0: fmt(f0), f1: fmt(f1), x2: fmt(x2), err: fmt(err) });
    x0 = x1; x1 = x2;
    if (err < tol) break;
  }

  return {
    type: 'root', root: x1, fc: f(x1), iter: rows.length, rows,
    cols: ['n', 'x₀', 'x₁', 'f(x₀)', 'f(x₁)', 'x₂', '|x₂−x₁|'],
    keys: ['n', 'x0', 'x1', 'f0', 'f1', 'x2', 'err'],
  };
}

// ════════════════════════════════════════════════
//  RESULT RENDERER
// ════════════════════════════════════════════════

function renderResult(res) {
  const mainEl  = document.getElementById('resultMain');
  const tableEl = document.getElementById('resultTable');
  mainEl.innerHTML = ''; tableEl.innerHTML = '';

  // ── Boxes ──
  if (res.type === 'root') {
    let fval = '—';
    try { fval = fmt(parseExpr(getVal('fx'))(res.root)); } catch {}
    mainEl.innerHTML =
      box('Akar Persamaan', fmt(res.root), 'big') +
      box('f(akar)', fval) +
      box('Iterasi', res.iter);
  }

  // ── Table ──
  if (res.rows && res.rows.length > 0) {
    tableEl.innerHTML = `
      <div class="table-section-label">Detail Perhitungan</div>
      <table class="iter-table">
        <thead><tr>${res.cols.map(c => `<th>${c}</th>`).join('')}</tr></thead>
        <tbody>${res.rows.map((r, idx) =>
          `<tr class="${idx === res.rows.length - 1 ? 'row-final' : ''}">
            ${res.keys.map(k => `<td>${r[k] !== undefined ? r[k] : '—'}</td>`).join('')}
          </tr>`
        ).join('')}</tbody>
      </table>`;
  }
}

function box(label, value, cls = '') {
  return `<div class="result-box">
    <div class="result-label">${label}</div>
    <div class="result-value ${cls}">${value}</div>
  </div>`;
}

function renderError(msg) {
  document.getElementById('resultMain').innerHTML = `<div class="error-msg">⚠️ ${msg}</div>`;
  document.getElementById('resultTable').innerHTML = '';
}

// ── COPY ───────────────────────────────────────
function copyResult() {
  const t = (document.getElementById('resultMain').innerText + '\n' +
             document.getElementById('resultTable').innerText).trim();
  navigator.clipboard.writeText(t)
    .then(() => showToast('✅ Hasil disalin ke clipboard'))
    .catch(() => showToast('Gagal menyalin'));
}

// ── RESET ──────────────────────────────────────
function resetForm() {
  document.querySelectorAll('.input-field').forEach(el => { el.value = ''; });
  document.getElementById('resultCard').style.display = 'none';
  showToast('↺ Form direset');
}

// ── TOAST ──────────────────────────────────────
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2800);
}

// ── NAVIGATION ─────────────────────────────────
function switchMethod(method) {
  state.method = method;
  document.querySelectorAll('.method-btn').forEach(b => b.classList.toggle('active', b.dataset.method === method));
  const info = METHODS[method] || {};
  document.getElementById('calcTitle').textContent  = info.title || method;
  document.getElementById('calcBadge').textContent  = info.badge || '';
  document.getElementById('infoBody').textContent   = info.info  || '';
  document.getElementById('resultCard').style.display = 'none';
  renderInputs(method);
}

// ── INIT ───────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Sidebar method buttons
  document.querySelector('.sidebar').addEventListener('click', e => {
    const btn = e.target.closest('.method-btn');
    if (btn) switchMethod(btn.dataset.method);
  });

  // Action buttons
  document.getElementById('btnHitung').addEventListener('click', compute);
  document.getElementById('btnReset').addEventListener('click', resetForm);
  document.getElementById('btnContoh').addEventListener('click', loadExample);
  document.getElementById('btnCopy').addEventListener('click', copyResult);

  // Ctrl+Enter shortcut
  document.addEventListener('keydown', e => {
    if (e.ctrlKey && e.key === 'Enter') compute();
  });

  // Mobile menu toggle
  document.getElementById('menuToggle').addEventListener('click', () => {
    document.getElementById('navTabs').classList.toggle('open');
  });

  // Close mobile nav when clicking outside
  document.addEventListener('click', e => {
    const nav = document.getElementById('navTabs');
    if (nav.classList.contains('open') && !nav.contains(e.target) && e.target.id !== 'menuToggle') {
      nav.classList.remove('open');
    }
  });

  // Initial render
  switchMethod('biseksi');
}); 