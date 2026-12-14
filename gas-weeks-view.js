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


  function addFilmPlayback(container) {
    if (!container) return;
    for (const [index, video] of [...container.querySelectorAll('video')].entries()) {
      const figure = video.closest('figure');
      if (!figure || figure.querySelector('.gas-film-play')) continue;
      const button = document.createElement('button'), state = document.createElement('span');
      const name = '영상 ' + String.fromCharCode(65 + index);
      button.type = 'button'; button.className = 'gas-film-play'; button.textContent = name + ' 처음부터 재생';
      state.setAttribute('role','status');
      button.onclick = async () => {
        try {
          video.currentTime = 0;
          await video.play();
          state.textContent = name + ' 재생 중';
        } catch (error) {
          state.textContent = '영상을 열 수 없습니다. 아래 장면 기록에서 같은 시각을 확인하세요.';
        }
      };
      video.after(button, state);
    }
  }

  // 교사가 보는 원자료와 학생이 기록할 근거를 같은 장에 둔다.
  const stages = [...box.querySelectorAll('article.slide')];
  const evidence = [...document.querySelectorAll('#worksheet .evidence')];
  const model = document.querySelector('#worksheet .model');
  const cardFor = week => evidence.find(card => {
    const span = range(card.querySelector('b')?.textContent || '');
    return span && week >= span[0] && week <= span[1];
  });
  for (const [index, stage] of stages.entries()) {
    const week = +stage.dataset.week;
    if (!week) continue;
    const heading = stage.querySelector('h3');
    let prompt = [...stage.querySelectorAll(':scope > p b, .prompt')].at(-1);
    if (!prompt) {
      prompt = document.createElement('p');
      prompt.textContent = '시범에서 읽은 자료 한 항목과 그 항목이 있는 위치를 짝에게 말해 보세요.';
      stage.append(prompt);
    }
    prompt.classList.add('prompt');
    if (!stage.classList.contains('wk') && model) {
      const panel = document.createElement('aside');
      panel.className = 'gas-stage-evidence';
      const sample = model.cloneNode(true);
      sample.querySelectorAll('button,[role="status"]').forEach(node => node.remove());
      addFilmPlayback(sample);
      panel.append(sample);
      const card = cardFor(week);
      if (card) {
        const copy = card.cloneNode(true);
        copy.removeAttribute('id'); copy.hidden = false; panel.append(copy);
      }
      // 사진 대신 제공되는 장면 기록을 인쇄할 때도 그 시각을 읽을 수 있다.
      if (sample.querySelector('video') && week !== 12 && week < 16) {
        const first = cardFor(12);
        if (first) { const copy=first.cloneNode(true);copy.removeAttribute('id');copy.hidden=false;panel.append(copy); }
      }
      stage.append(panel);
    }
  }
  const params = new URLSearchParams(location.search);
  function mountStage() {
    if (!window.SlideActivity || !box.isConnected) return;
    const stage = stages.find(item => !item.hidden);
    if (!stage || stage.querySelector(':scope > .slide-activity-nav')) return;
    const idx = stages.indexOf(stage), week=+stage.dataset.week;
    const title=stage.querySelector('h3').textContent.trim(), question=stage.querySelector('.prompt').textContent.trim();
    const target = new URL(location.pathname, location.href);
    target.searchParams.set('slide', String(idx+1));target.hash='slides';
    const source=[...stage.children].filter(e=>!e.matches('h3,small,.slide-activity-nav,.wk-swipe'));
    const opened=window.SlideActivity.mount({
      title, source, questions:[question,'원자료에서 짝이 다시 찾을 수 있도록 행·사진 위치 또는 영상 시각을 기록하세요.'],
      items:[{label:'이 주의 짝 실습·인쇄지',url:'handout/class-w'+pad(week)+'.html'},
        {label:'원래 단원별 교재 목차',url:'https://hongyul67-cpu.github.io/gas-craftsman-master/?bp-order=1'}],
      url:target.href, key:'gas/'+location.pathname.split('/').at(-1)+'/'+(idx+1),
      anchor:stage.lastElementChild, where:'afterend',
      current:params.get('slide')===String(idx+1)
    });
    if (opened) addFilmPlayback(document.getElementById('slide-activity-record'));
  }
  function startStage() {
    const requested=Number(params.get('slide'));
    if (Number.isInteger(requested) && requested>=1 && requested<=stages.length) window.showSlide(requested-1);
    mountStage();
    if (pos && box.isConnected) new MutationObserver(mountStage).observe(pos,{childList:true,characterData:true,subtree:true});
  }
  const stageStyle=document.createElement('style');
  stageStyle.textContent='.gas-stage-evidence{margin:.75rem 0}.gas-stage-evidence img{max-width:100%;height:auto}.gas-stage-evidence video{width:min(100%,300px)}@media print{body.slide-activity-page main#slide-activity-record{display:block!important}body.slide-activity-page .gas-stage-evidence video{display:none}body.slide-activity-page .model,body.slide-activity-page .evidence{margin:2mm 0;padding:2mm}body.slide-activity-page .gas-stage-evidence img{max-height:65mm;object-fit:contain}}';
  document.head.append(stageStyle);
  function attachStage() {
    if (window.SlideActivity) {startStage();return;}
    const script=document.createElement('script');
    script.src=['file:'].includes(location.protocol)||['localhost','127.0.0.1'].includes(location.hostname)?'../links/slide-activity.js':'https://hongyul67-cpu.github.io/links/slide-activity.js';
    script.onload=startStage;document.head.append(script);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attachStage,{once:true});else attachStage();
})();
