'use strict';
/* 주차 설명·시범 장과 주차 확인 연습을 수업 화면에 잇는다. gas-weeks.js 다음, 수업 안쪽 슬라이드 스크립트보다 먼저 실행된다.
   - 기존 장(「2차시 · 3~4주」) 뒤에 그 주들의 설명 장(없던 것만)과 시범 장(그 주 유인물의 받는 자료 + 예제)을 끼운다.
   - 기존 장의 머리표는 「3주(다음 주까지) · 2차시」처럼 주를 앞으로 옮겨 바꿔 이동 띠의 ?w=N 이 그 주 첫 장을 찾게 한다.
   - #practice 에 주마다 두 문항. 한 번 고르면 바로 채점하고 다시 고를 수 없다.
   - 슬라이드 아래에 지금 보는 주의 유인물·연습·보충지·파일 과제 단추. */
(() => {
  const W = window.gasWeeks;
  if (!W) return;
  const MOD = W.mods[location.pathname.split('/').pop() || ''];
  if (!MOD) return;
  const [m, a, b] = MOD, pad = w => String(w).padStart(2, '0');
  const box = document.getElementById('slides');
  if (!box) return;
  const range = t => { const r = t.match(/(\d+)\s*(?:~\s*(\d+))?주/); return r ? [+r[1], +(r[2] || r[1])] : null; };

  const css = document.createElement('style');
  css.textContent = '.slide.wk figure{margin:.5rem auto}.slide.wk svg{max-width:100%;height:auto}.slide.wk table{border-collapse:collapse;width:100%!important;margin:.4rem 0}'
    + '.slide.wk td,.slide.wk th{border:1px solid #b9c4c9;padding:.2rem .4rem}.slide.wk td.hd-blank{min-width:2.5em;height:1.6em}.slide.wk .hd-two{display:grid;gap:.6rem;align-items:start}'
    + '.slide.wk .wk-ref{background:#fff;border:1px solid #c8d2d6;border-radius:.4rem;padding:.5rem;margin:.4rem 0}.slide.wk .hd-cap{font-weight:700;margin:0 0 .3rem}'
    + '.wk-links{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.7rem}.wk-links a,.wk-sheets a{font-weight:650}'
    + '#practice .wk-q{border-top:1px solid #d5dde0;padding-top:.6rem;margin-top:.6rem}#practice .wk-q.now{background:#f3f8fb}'
    + '#practice .row{display:flex;flex-wrap:wrap;gap:.4rem;margin:.3rem 0}#practice button.ok{background:#e3f4e6;border-color:#2f7d3b;color:#1d5527;opacity:1}'
    + '#practice button.no{background:#fbe7e5;border-color:#b3392f;color:#8a241c;opacity:1}'
    + '.slide.wk .wk-ref,.slide.wk .wk-ex{overflow-x:auto}.slide.wk td,.slide.wk th{word-break:keep-all}'
    + '@media(max-width:820px){.slide.wk .hd-two{grid-template-columns:1fr!important}.slide.wk figure{width:auto!important}.slide.wk div[style*="display:flex"]{display:block!important}.slide.wk .hd-two figure svg,.slide.wk div[style*="display:flex"] figure svg{display:block;width:100%;max-width:420px;margin:0 auto}.slide.wk table{font-size:.86em}.slide.wk td,.slide.wk th{padding:.15rem .25rem}}'
    + '@media print{#practice,.wk-links,.wk-sheets{display:none!important}}';
  document.head.append(css);

  /* 그림마다 화살촉 id 가 모두 a 라서, 숨은 장의 촉을 가리키면 화살표 끝이 안 그려진다 → 그림마다 다른 id 로 */
  let arrowNo = 0;
  const ownArrows = s => s.querySelectorAll('svg').forEach(g => {
    const own = {};
    g.querySelectorAll('marker[id]').forEach(k => { const id = k.id; k.id = own[id] = id + '-wk' + (++arrowNo); });
    for (const at of ['marker-start', 'marker-mid', 'marker-end']) g.querySelectorAll('[' + at + ']').forEach(e => {
      const m = /^url\(#([^)]+)\)$/.exec(e.getAttribute(at)); if (m && own[m[1]]) e.setAttribute(at, 'url(#' + own[m[1]] + ')');
    });
  });
  const mk = (week, kind, x) => {
    const s = document.createElement('article'); s.className = 'slide wk'; s.hidden = true;
    const small = document.createElement('small'); small.textContent = x.h.split(' · ')[0] + (kind === 'demo' ? '' : ' · 설명');
    const h = document.createElement('h3'); h.textContent = x.h.split(' · ').slice(1).join(' · ');
    s.append(small, h); s.insertAdjacentHTML('beforeend', x.html); ownArrows(s); s.dataset.week = week;
    return s;
  };
  const orig = Array.from(box.querySelectorAll('article.slide'));
  orig.forEach(s => {
    const sm = s.querySelector('small'); if (!sm) return;
    const r = range(sm.textContent); if (!r) return;
    s.dataset.week = r[0];
    /* 「3차시 · 3~4주」 → 「3주(다음 주까지) · 3차시」: 주를 앞에 두어 새 장(「4주 · 설명」)과 같은 꼴로 */
    const wk = r[1] > r[0] ? r[0] + '주(다음 주까지)' : r[0] + '주';
    const rest = sm.textContent.replace(/\s*·?\s*\d+\s*(?:~\s*\d+\s*)?주\s*·?\s*/, ' ').trim();
    sm.textContent = rest ? wk + ' · ' + rest : wk;
    let at = s;
    for (let w = Math.max(r[0], a); w <= Math.min(r[1], b); w++) {
      if (w > r[0] && W.extra[w]) { const e = mk(w, 'extra', W.extra[w]); at.after(e); at = e; }
      if (W.demo[w]) { const d = mk(w, 'demo', W.demo[w]); at.after(d); at = d; }
    }
  });

  /* 이번 주 자료 단추 */
  const strip = document.createElement('nav'); strip.className = 'wk-links'; strip.setAttribute('aria-label', '이번 주 자료');
  (box.querySelector('.controls') || box.lastElementChild).after(strip);

  /* 주차 확인 연습 */
  const weeks = []; for (let w = a; w <= b; w++) weeks.push(w);
  const sec = document.createElement('section'); sec.id = 'practice';
  sec.innerHTML = '<h2>주차별 확인 연습</h2><p>주마다 두 문항입니다. 한 번 고르면 바로 채점되고 다시 고를 수 없습니다. 틀린 문항은 해설을 읽고 그 주 유인물로 돌아가세요.</p><div class="wk-list"></div>';
  const list = sec.querySelector('.wk-list'), groups = {};
  for (const w of weeks) {
    const g = document.createElement('div'); g.className = 'wk-q'; groups[w] = g;
    const h = document.createElement('h3'); h.textContent = w + '주 확인 연습'; g.append(h);
    const go = document.createElement('p');
    go.innerHTML = `<a href="handout/w${pad(w)}.html">${w}주 유인물</a> · <a href="handout/m${m}-plus.html">보충지 ${m}</a>`; g.append(go);
    (W.practice[w] || []).forEach((p, i) => {
      const item = document.createElement('div');
      const q = document.createElement('p'), qb = document.createElement('b'); qb.textContent = (i + 1) + '. ' + p.q; q.append(qb); item.append(q);
      const row = document.createElement('div'); row.className = 'row'; item.append(row);
      const out = document.createElement('p'); out.setAttribute('role', 'status');
      p.o.forEach((o, k) => {
        const btn = document.createElement('button'); btn.type = 'button'; btn.textContent = o;
        btn.onclick = () => {
          row.querySelectorAll('button').forEach((x, j) => { x.disabled = true; if (j === p.k) x.classList.add('ok'); });
          if (k !== p.k) btn.classList.add('no');
          out.textContent = (k === p.k ? '맞았습니다. ' : '아쉬워요. 정답은 「' + p.o[p.k] + '」. ') + p.why;
        };
        row.append(btn);
      });
      item.append(out); g.append(item);
    });
    list.append(g);
  }
  (document.getElementById('worksheet') || box).before(sec);
  const nav = document.querySelector('main > header nav');
  if (nav) {
    const pr = document.createElement('a'); pr.href = '#practice'; pr.textContent = '주차 확인 연습'; nav.append(pr);
    const hw = document.createElement('p'); hw.className = 'wk-sheets';
    hw.innerHTML = '주차 유인물(A4) ' + weeks.map(w => `<a href="handout/w${pad(w)}.html">${w}주</a>`).join(' · ') + ` · <a href="handout/m${m}-plus.html">보충지 ${m}</a>`;
    nav.after(hw);
  }

  function setWeek(w) {
    strip.innerHTML = `<a href="handout/w${pad(w)}.html">${w}주 유인물</a><a href="#practice">${w}주 확인 연습</a><a href="handout/m${m}-plus.html">보충지 ${m}</a><a href="#assignment">파일 과제</a>`;
    for (const k in groups) groups[k].classList.toggle('now', +k === w);
    if (groups[w] && list.firstElementChild !== groups[w]) list.prepend(groups[w]);
  }
  function sync() {
    const v = Array.from(box.querySelectorAll('article.slide')).find(s => !s.hidden);
    const w = v && +v.dataset.week;
    if (w) setWeek(Math.min(Math.max(w, a), b));
  }
  const pos = document.getElementById('position');
  if (pos) new MutationObserver(sync).observe(pos, {childList: true, characterData: true, subtree: true});
  const qw = parseInt(new URLSearchParams(location.search).get('w'), 10);
  setWeek(qw >= a && qw <= b ? qw : a);
})();
