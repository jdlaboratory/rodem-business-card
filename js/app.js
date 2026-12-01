/* 로뎀세무법인 명함 제작
 * 좌표 단위: pt (원본 PDF 기준, 52×92mm = 147.402×260.787pt)
 * 모든 텍스트는 opentype.js로 벡터 path로 변환 → 미리보기/PNG/PDF 결과가 동일
 */
(() => {
  'use strict';

  /* ================= 비밀번호 ================= */
  // SHA-256('rodem1122')
  const PW_HASH = '4090718b0646573cb537d8552f51b73de077f4b17fcd466ef8f0a974f05d2fd6';
  const MAX_FAIL = 5;
  const K_FAIL = 'rbc_fail', K_LOCK = 'rbc_locked', K_AUTH = 'rbc_auth_until', K_DATA = 'rbc_data_v1', K_TOKEN = 'rbc_at_token';
  const AUTH_HOURS = 12; // 인증 유지 시간 (Airtable 버튼으로 새 탭이 열릴 때마다 묻지 않도록)

  const store = {
    get(s, k) { try { return s.getItem(k); } catch { return null; } },
    set(s, k, v) { try { s.setItem(k, v); } catch { /* noop */ } },
    del(s, k) { try { s.removeItem(k); } catch { /* noop */ } },
  };
  const LS = window.localStorage, SS = window.sessionStorage;

  async function sha256(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  const $ = (s, el = document) => el.querySelector(s);
  const gate = $('#gate'), app = $('#app');
  const pw = $('#pw'), pwBtn = $('#pwBtn'), gateMsg = $('#gateMsg');

  function lockUI() {
    pw.disabled = true; pwBtn.disabled = true;
    gateMsg.textContent = `비밀번호를 ${MAX_FAIL}회 이상 틀려 접속이 차단되었습니다. 관리자에게 문의하세요.`;
  }

  // Airtable 버튼(URL에 ?name=... 포함)으로 열린 경우:
  // 비밀 키(k)가 맞으면 비밀번호 없이 진행, 키가 없거나 틀리면 일반 비밀번호 화면.
  // 키 원문은 Airtable 버튼 수식에만 있고, 코드에는 SHA-256 해시만 둔다.
  const URL_KEY_HASH = '8f517b89ec4cfce66c117fa8797d0591eecc090783a67f0e3ce4b75d8e60888b';
  const QS = new URLSearchParams(location.search);
  const URL_MODE = QS.has('name');

  // 설정 링크(#token=pat...)로 열면 Airtable 토큰을 이 브라우저에 저장하고 주소창에서 즉시 제거
  // (# 뒤 값은 서버로 전송되지 않음. 토큰은 코드/저장소에 넣지 않는다)
  (function captureToken() {
    const m = location.hash.match(/^#token=(pat[\w.]+)$/);
    if (!m) return;
    store.set(LS, K_TOKEN, m[1]);
    history.replaceState(null, '', location.pathname + location.search);
  })();

  async function initGate() {
    if (URL_MODE && QS.get('k') && (await sha256(QS.get('k'))) === URL_KEY_HASH) { enterApp(); return; }
    if (store.get(LS, K_LOCK) === '1') { lockUI(); return; }
    if (Number(store.get(LS, K_AUTH) || 0) > Date.now()) { enterApp(); return; }
    $('#gateForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (store.get(LS, K_LOCK) === '1') { lockUI(); return; }
      const ok = (await sha256(pw.value)) === PW_HASH;
      if (ok) {
        store.del(LS, K_FAIL);
        store.set(LS, K_AUTH, String(Date.now() + AUTH_HOURS * 3600e3));
        enterApp();
      } else {
        const n = (parseInt(store.get(LS, K_FAIL) || '0', 10) || 0) + 1;
        store.set(LS, K_FAIL, String(n));
        pw.value = '';
        if (n >= MAX_FAIL) { store.set(LS, K_LOCK, '1'); lockUI(); }
        else gateMsg.textContent = `비밀번호가 올바르지 않습니다. (${n}/${MAX_FAIL})`;
      }
    });
  }

  let started = false;
  function enterApp() {
    gate.hidden = true; app.hidden = false;
    if (!started) { started = true; startEditor(); }
  }

  /* ================= 레이아웃 상수 (원본 PDF 실측) ================= */
  const W = 147.402, H = 260.787;
  const BLEED = 2.835;            // 1mm
  const SAFE = BLEED + 8.504;     // 재단선 안쪽 3mm
  const GREEN = '#0d6746', INK = '#2c2523', WHITE = '#ffffff';

  const L = {
    header: { h: 75.037 },
    backLogo: { x: 70.6128, y: 12.1168 },
    frontLogo: { x: 42.7945, y: 110.3333, s: 61.835 / 61.81 },
    frontUrl: { x: 42.402, y: 248.896, size: 7, w: 'Medium', tr: -0.008, text: 'www.rodemtax.com' },
    name: { x: 17.176, y: 38.848, size: 11, w: 'ExtraBold', tr: 0.1 },
    branch: { x: 17.571, y: 51.927, size: 7, w: 'Bold', tr: -0.02 },
    title: { x: 17.508, y: 62.105, size: 7, w: 'Bold', tr: -0.02 },
    items: { x: 17.571, y: 93.794, lead: 8.799, size: 7, tr: -0.02, labelW: 'SemiBold', valueW: 'Regular' },
    limitY: 250,      // 마지막 줄 baseline 권장 한계
    limitX: W - SAFE, // 우측 안전영역
  };

  const DEFAULT = {
    name: '김종석',
    branch: '본점',
    title: '대표 | 세무사',
    items: [
      { label: '직통번호', value: '010 3018 2711' },
      { label: 'E-mail', value: 'jskim@rodemtax.com' },
      { label: 'Tel', value: '032 821 2711' },
      { label: 'Fax', value: '032 821 2712' },
      { label: 'Homepage', value: 'www.rodemtax.com' },
      { label: 'Address', value: '인천광역시 연수구 인천타워대로 323\n송도센트로드 A동 20층' },
    ],
  };

  /* ================= 폰트 ================= */
  const FONT_BASE = 'https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/static/woff/Pretendard-';
  const WEIGHTS = ['Regular', 'Medium', 'SemiBold', 'Bold', 'ExtraBold'];
  const fonts = {};

  function loadFont(w) {
    return new Promise((res, rej) => {
      opentype.load(FONT_BASE + w + '.woff', (err, f) => err ? rej(err) : res(f));
    });
  }

  // 텍스트 → path data (자간 tr: em 단위, 커닝 적용)
  function textPath(text, x, y, size, weight, tr) {
    const font = fonts[weight];
    const scale = size / font.unitsPerEm;
    // Pretendard 커닝은 GPOS Extension 룩업이라 opentype.js가 못 읽음 → kern.js의 사전 추출 쌍 사용 (em 단위)
    const kt = (window.PRETENDARD_KERN || {})[weight] || {};
    const chars = Array.from(text);
    let cx = x, d = '';
    for (let i = 0; i < chars.length; i++) {
      const g = font.charToGlyph(chars[i]);
      d += g.getPath(cx, y, size).toPathData(3);
      let adv = g.advanceWidth * scale + tr * size;
      if (i < chars.length - 1) adv += (kt[chars[i] + chars[i + 1]] || 0) * size;
      cx += adv;
    }
    return { d, right: cx - tr * size };
  }

  /* ================= 로고 ================= */
  let frontLogoPaths = '', backLogoPaths = '';
  async function loadLogo(url) {
    const txt = await (await fetch(url)).text();
    const doc = new DOMParser().parseFromString(txt, 'image/svg+xml');
    return [...doc.querySelectorAll('path')].map(p => `<path d="${p.getAttribute('d')}"/>`).join('');
  }

  /* ================= SVG 생성 ================= */
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const normTitle = s => s.trim().replace(/\s*\|\s*/g, '  |  ');

  function svgWrap(inner, guide) {
    let g = '';
    if (guide) {
      g = `<g fill="none" stroke-width="0.4" stroke-dasharray="2 1.5">
        <rect x="${BLEED}" y="${BLEED}" width="${W - 2 * BLEED}" height="${H - 2 * BLEED}" stroke="#e5383b"/>
        <rect x="${SAFE}" y="${SAFE}" width="${W - 2 * SAFE}" height="${H - 2 * SAFE}" stroke="#3a86ff"/>
      </g>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}pt" height="${H}pt">` +
      `<rect x="0" y="0" width="${W}" height="${H}" fill="${WHITE}"/>${inner}${g}</svg>`;
  }

  function buildFront(guide) {
    const u = L.frontUrl;
    const t = textPath(u.text, u.x, u.y, u.size, u.w, u.tr);
    const inner =
      `<g transform="translate(${L.frontLogo.x} ${L.frontLogo.y}) scale(${L.frontLogo.s})" fill="${GREEN}">${frontLogoPaths}</g>` +
      `<path d="${t.d}" fill="${GREEN}"/>`;
    return svgWrap(inner, guide);
  }

  function buildBack(data, guide) {
    const warns = [];
    let white = '', green = '', ink = '';
    const add = (o, text) => text ? textPath(text, o.x, o.y, o.size, o.w, o.tr) : { d: '', right: 0 };

    white += add(L.name, data.name.trim()).d;
    white += add(L.branch, data.branch.trim()).d;
    white += add(L.title, normTitle(data.title)).d;

    const it = L.items;
    let y = it.y;
    const check = (r, label) => { if (r.right > L.limitX) warns.push(`"${label}" 줄이 오른쪽 안전영역을 넘습니다.`); };
    data.items.forEach((item) => {
      const label = item.label.trim();
      const lines = item.value.split('\n').map(s => s.trim()).filter(Boolean);
      if (!label && !lines.length) return;
      if (label) {
        const r = textPath(label, it.x, y, it.size, it.labelW, it.tr);
        green += r.d; check(r, label); y += it.lead;
      }
      lines.forEach(line => {
        const r = textPath(line, it.x, y, it.size, it.valueW, it.tr);
        ink += r.d; check(r, line); y += it.lead;
      });
      y += it.lead; // 항목 사이 빈 줄
    });
    const lastBaseline = y - 2 * it.lead;
    if (lastBaseline > L.limitY) warns.push('연락처 항목이 너무 많아 하단 안전영역을 넘습니다. 항목/줄 수를 줄여주세요.');

    const inner =
      `<rect x="0" y="0" width="${W}" height="${L.header.h}" fill="${GREEN}"/>` +
      `<g transform="translate(${L.backLogo.x} ${L.backLogo.y})" fill="${WHITE}">${backLogoPaths}</g>` +
      `<path d="${white}" fill="${WHITE}"/>` +
      `<path d="${green}" fill="${GREEN}"/>` +
      `<path d="${ink}" fill="${INK}"/>`;
    return { svg: svgWrap(inner, guide), warns };
  }

  /* ================= 상태 / 에디터 ================= */
  let data;
  function loadData() {
    try {
      const d = JSON.parse(store.get(LS, K_DATA));
      if (d && Array.isArray(d.items)) return d;
    } catch { /* noop */ }
    return structuredClone(DEFAULT);
  }
  let atMode = false; // Airtable 레코드 편집 중에는 로컬 초안을 덮어쓰지 않음
  const saveData = () => { if (!atMode) store.set(LS, K_DATA, JSON.stringify(data)); };

  const itemsEl = $('#items');
  function renderItems() {
    itemsEl.innerHTML = '';
    data.items.forEach((item, i) => {
      const el = document.createElement('div');
      el.className = 'item';
      el.innerHTML = `
        <div class="item-head">
          <input class="lab" placeholder="항목명 (예: Tel)" value="${esc(item.label).replace(/"/g, '&quot;')}">
          <div class="item-btns">
            <button type="button" data-a="up" title="위로" ${i === 0 ? 'disabled' : ''}>▲</button>
            <button type="button" data-a="down" title="아래로" ${i === data.items.length - 1 ? 'disabled' : ''}>▼</button>
            <button type="button" data-a="del" class="del" title="삭제">✕</button>
          </div>
        </div>
        <textarea class="val" rows="${Math.max(1, item.value.split('\n').length)}" placeholder="내용">${esc(item.value)}</textarea>`;
      el.querySelector('.lab').addEventListener('input', e => { item.label = e.target.value; update(); });
      const ta = el.querySelector('.val');
      ta.addEventListener('input', e => {
        item.value = e.target.value;
        ta.rows = Math.max(1, item.value.split('\n').length);
        update();
      });
      el.querySelector('.item-btns').addEventListener('click', e => {
        const a = e.target.closest('button')?.dataset.a;
        if (!a) return;
        if (a === 'del') data.items.splice(i, 1);
        if (a === 'up' && i > 0) [data.items[i - 1], data.items[i]] = [data.items[i], data.items[i - 1]];
        if (a === 'down' && i < data.items.length - 1) [data.items[i + 1], data.items[i]] = [data.items[i], data.items[i + 1]];
        renderItems(); update();
      });
      itemsEl.appendChild(el);
    });
  }

  function fillFields() {
    document.querySelectorAll('[data-key]').forEach(inp => { inp.value = data[inp.dataset.key]; });
  }

  const guideEl = $('#guide');
  function update() {
    saveData();
    const guide = guideEl.checked;
    $('#cardFront').innerHTML = buildFront(guide);
    const b = buildBack(data, guide);
    $('#cardBack').innerHTML = b.svg;
    const warn = $('#warn');
    warn.hidden = !b.warns.length;
    warn.innerHTML = [...new Set(b.warns)].map(esc).join('<br>');
  }

  /* ================= 내보내기 ================= */
  const fileBase = () => `명함_${(data.name.trim() || '이름없음').replace(/[\\/:*?"<>|]/g, '')}`;

  function download(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  async function svgToPng(svg, dpi) {
    const px = v => Math.round(v / 72 * dpi);
    const img = new Image();
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    try {
      img.src = url;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = px(W); c.height = px(H);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      return await new Promise(r => c.toBlob(r, 'image/png'));
    } finally { URL.revokeObjectURL(url); }
  }

  // 앞면+뒷면 2페이지 벡터 PDF
  async function makePdf(svgs) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'pt', format: [W, H], orientation: 'portrait', compress: true });
    const holder = document.createElement('div');
    holder.style.cssText = 'position:fixed;left:-9999px;top:0;width:10px;height:10px;overflow:hidden';
    document.body.appendChild(holder);
    try {
      for (let i = 0; i < svgs.length; i++) {
        if (i > 0) doc.addPage([W, H], 'portrait');
        holder.innerHTML = svgs[i];
        await doc.svg(holder.firstElementChild, { x: 0, y: 0, width: W, height: H });
      }
    } finally { holder.remove(); }
    return doc.output('blob');
  }

  /* ================= Airtable 버튼 (URL 파라미터) ================= */
  // Airtable '직원' 테이블 버튼 필드의 URL 수식이 직원 정보를 쿼리로 넘김 → 명함을 그리고 PNG 다운로드
  // 파라미터: rec(레코드 ID, 저장용), name, branch, rank(콤마 구분), team, direct, mobile, email, fax
  const URL_PNG_WIDTH = 720; // 가로 720px (세로 1274px, 기존 명함이미지와 동일 규격)
  const URL_DPI = URL_PNG_WIDTH / W * 72;
  // 지점별 고정 정보 (fax: 팩스번호가 비었을 때의 기본값, 본점은 팩스번호 값만 사용)
  const BRANCH = {
    '본점': { tel: '032 821 2711', fax: '', address: '인천광역시 연수구 인천타워대로 323\n송도센트로드 A동 20층' },
    '송도점': { tel: '032 719 3602', fax: '070 8668 5603', address: '인천광역시 연수구 인천타워대로 323\n송도센트로드 A동 8층 8001-8006호' },
    '인천논현점': { tel: '032 710 6211', fax: '070 7580 1690', address: '인천 남동구 호구포로 210 2층' },
  };
  const HOMEPAGE = 'www.rodemtax.com';

  const fmtPhone = s => String(s || '').replace(/[()]/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  const stripBranch = t => String(t || '').replace(/^(본점|송도점|송도|인천논현점|인천논현)\s*/, '').trim();

  function paramsToCard(q) {
    const g = k => (q.get(k) || '').trim();
    const branch = g('branch');
    const ranks = g('rank').split(',').map(s => s.trim()).filter(Boolean).join(' · ');
    let team = stripBranch(g('team'));
    if (['퇴사', '휴직'].includes(team)) team = '';
    const title = [ranks, team].filter(Boolean).join(' | ');

    const b = BRANCH[branch] || {};
    const direct = fmtPhone(g('direct')), mobile = fmtPhone(g('mobile'));
    const items = [];
    if (direct && mobile) items.push({ label: '직통번호 | Mobile', value: `${direct} | ${mobile}` });
    else if (direct) items.push({ label: '직통번호', value: direct });
    else if (mobile) items.push({ label: 'Mobile', value: mobile });
    if (g('email')) items.push({ label: 'E-mail', value: g('email') });
    if (b.tel) items.push({ label: 'Tel', value: b.tel });
    const fax = fmtPhone(g('fax')) || b.fax;
    if (fax) items.push({ label: 'Fax', value: fax });
    items.push({ label: 'Homepage', value: HOMEPAGE });
    if (b.address) items.push({ label: 'Address', value: b.address });

    return { name: g('name'), branch, title, items };
  }

  /* ---- '에어테이블에 저장하기': 뒷면 PNG → 명함이미지, 전체 PDF → 명함PDF (기존 첨부는 교체) ---- */
  const AT = {
    base: 'appwnl9WZZ2Yz3pH2',   // 전체고객 및 직원관리
    table: 'tblAcIIngQTcrRWMA',  // 직원
    png: 'fldsHFPszk86HwL0V',    // 명함이미지 (첨부)
    pdf: 'fldPd1WzdBs4UxrPn',    // 명함PDF (첨부)
  };
  const REC = (r => (r && /^rec[A-Za-z0-9]{14}$/.test(r) ? r : null))(QS.get('rec'));
  const getToken = () => store.get(LS, K_TOKEN) || '';
  const setStatus = (msg, cls = '') => { const el = $('#atStatus'); el.textContent = msg; el.className = 'at-status ' + cls; };

  async function atFetch(url, opts = {}) {
    const res = await fetch(url, {
      ...opts,
      headers: { Authorization: `Bearer ${getToken()}`, 'Content-Type': 'application/json', ...(opts.headers || {}) },
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error((body.error && (body.error.message || body.error.type)) || body.error || `HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return body;
  }

  const blobToBase64 = blob => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1]);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });

  // 첨부 업로드 후 새로 올라간 첨부의 id 반환 (업로드 API 한도: 파일당 5MB)
  async function atAttach(field, blob, contentType, filename, oldIds) {
    const up = await atFetch(`https://content.airtable.com/v0/${AT.base}/${REC}/${field}/uploadAttachment`, {
      method: 'POST',
      body: JSON.stringify({ contentType, filename, file: await blobToBase64(blob) }),
    });
    const list = (up.fields || {})[field] || Object.values(up.fields || {}).find(Array.isArray) || [];
    const fresh = list.filter(a => !oldIds.includes(a.id));
    const pick = (fresh.length ? fresh : list).slice(-1)[0];
    if (!pick) throw new Error('업로드 응답에 첨부가 없습니다.');
    return pick.id;
  }

  async function atSave() {
    if (!data.name.trim()) throw new Error('직원명이 비어 있습니다.');
    const who = data.name.trim();
    setStatus(`${who} — 파일 생성 중…`);
    const back = buildBack(data, false).svg;
    const png = await svgToPng(back, URL_DPI);
    const pdf = await makePdf([buildFront(false), back]);

    setStatus(`${who} — 기존 첨부 확인 중…`);
    const rec = await atFetch(`https://api.airtable.com/v0/${AT.base}/${AT.table}/${REC}?returnFieldsByFieldId=true`);
    const ids = f => (rec.fields[f] || []).map(a => a.id);

    setStatus(`${who} — 업로드 중…`);
    const pngId = await atAttach(AT.png, png, 'image/png', `${fileBase()}_뒷면.png`, ids(AT.png));
    const pdfId = await atAttach(AT.pdf, pdf, 'application/pdf', `${fileBase()}.pdf`, ids(AT.pdf));

    // 업로드가 모두 성공한 뒤에 기존 첨부를 정리 (실패 시 기존 파일은 그대로 남음)
    setStatus(`${who} — 기존 첨부 정리 중…`);
    await atFetch(`https://api.airtable.com/v0/${AT.base}/${AT.table}/${REC}`, {
      method: 'PATCH',
      body: JSON.stringify({ fields: { [AT.png]: [{ id: pngId }], [AT.pdf]: [{ id: pdfId }] } }),
    });
  }

  async function atRun() {
    const btn = $('#atSave'), form = $('#atTokenForm');
    if (!getToken()) {
      form.hidden = false;
      setStatus('Airtable 토큰이 필요합니다. 아래에 입력하면 이 브라우저에 저장됩니다.', 'err');
      $('#atToken').focus();
      return;
    }
    form.hidden = true;
    btn.disabled = true;
    try {
      await atSave();
      setStatus(`✓ ${data.name.trim()} — 명함이미지(PNG 720px)와 명함PDF(2페이지)를 저장했습니다. (기존 첨부 교체)`, 'ok');
    } catch (e) {
      console.error(e);
      if (e.status === 401 || e.status === 403) {
        form.hidden = false;
        setStatus(`토큰 권한 오류(${e.status}): ${e.message} — 토큰을 다시 입력하세요.`, 'err');
      } else setStatus(`저장 실패: ${e.message}`, 'err');
    } finally { btn.disabled = false; }
  }

  function urlInit() {
    atMode = true; // 로컬 초안을 덮어쓰지 않음
    data = paramsToCard(QS);
    fillFields(); renderItems(); update();
    $('#resetBtn').hidden = true;
    $('#atBar').hidden = false;
    setStatus(REC
      ? `${data.name || '(이름 없음)'} 명함 — 확인 후 상단 '에어테이블에 저장하기'를 누르세요. 화면에서 수정한 내용이 반영됩니다.`
      : `${data.name || '(이름 없음)'} 명함 — 버튼 URL에 rec(레코드 ID)가 없어 저장할 수 없습니다. 다운로드만 가능합니다.`);
    if (REC) {
      const save = $('#atSave');
      save.hidden = false;
      save.addEventListener('click', atRun);
      $('#atTokenForm').addEventListener('submit', e => {
        e.preventDefault();
        const v = $('#atToken').value.trim();
        if (!v) return;
        store.set(LS, K_TOKEN, v);
        $('#atToken').value = '';
        atRun();
      });
      $('#atTokenBtn').addEventListener('click', () => { const f = $('#atTokenForm'); f.hidden = !f.hidden; });
    } else $('#atTokenBtn').hidden = true;
    const btn = $('#atDownload');
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try { download(await svgToPng(buildBack(data, false).svg, URL_DPI), `${fileBase()}_뒷면.png`); }
      catch (e) { console.error(e); alert('다운로드 실패: ' + e.message); }
      finally { btn.disabled = false; }
    });
  }

  /* ================= 시작 ================= */
  async function startEditor() {
    const loading = $('#loading');
    try {
      const [fl, bl, ...fs] = await Promise.all([
        loadLogo('asset/front_logo.svg'),
        loadLogo('asset/back_logo_white.svg'),
        ...WEIGHTS.map(loadFont),
      ]);
      frontLogoPaths = fl; backLogoPaths = bl;
      WEIGHTS.forEach((w, i) => { fonts[w] = fs[i]; });
    } catch (e) {
      console.error(e);
      loading.textContent = '리소스를 불러오지 못했습니다. 새로고침 해주세요.';
      return;
    }
    loading.hidden = true;

    data = loadData();
    fillFields();
    renderItems();
    update();

    document.querySelectorAll('[data-key]').forEach(inp =>
      inp.addEventListener('input', () => { data[inp.dataset.key] = inp.value; update(); }));
    guideEl.addEventListener('change', update);
    $('#addItem').addEventListener('click', () => {
      data.items.push({ label: '', value: '' });
      renderItems(); update();
      itemsEl.lastElementChild?.querySelector('.lab').focus();
    });
    $('#resetBtn').addEventListener('click', () => {
      if (!window.confirm('입력한 내용을 지우고 초기값으로 되돌릴까요?')) return;
      data = structuredClone(DEFAULT);
      fillFields(); renderItems(); update();
    });
    $('#logoutBtn').addEventListener('click', () => { store.del(LS, K_AUTH); location.reload(); });

    if (URL_MODE) urlInit();
  }

  initGate();
})();
