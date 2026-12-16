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
  const propertyLesson = location.pathname.endsWith('/property-table.html');
  if (propertyLesson) {
  const checks = [
  [
    "무엇의 밀도인지 알려면 어떤 열이 필요할까요?",
    "물질과 상태를 담은 두 열을 먼저 짚습니다. ①은 모아의 기체이고, 20 °C와 절대압력 100 kPa에서의 밀도가 1.20 kg/m³입니다."
  ],
  [
    "P-1의 머리글에서 단위를 찾아 쓰세요. 온도 (   ) · 절대압력 (    ) · 밀도 (    )",
    "온도는 °C, 절대압력은 kPa, 밀도는 g/L입니다. 마지막 열의 숫자는 그 조건에서 기체 1 L의 질량이 몇 g인지 알려 줍니다."
  ],
  [
    "다른 온도의 기록도 같은 칸에 섞어도 될까요?",
    "다른 온도의 값은 구분합니다. ①과 ②는 모두 20 °C에서 절대압력 100 kPa인 기체이고 단위도 같습니다. ③은 40 °C입니다."
  ],
  [
    "두 밀도를 비교하기 전에 같아야 할 것 네 가지: 상태 · (    ) · (    ) · 단위",
    "빈칸은 온도와 압력입니다. P-2의 ① 메탄과 ② 프로판은 모두 기체이고 0 °C, 절대압력 101.3 kPa, 단위 g/L가 같습니다. ③ 프로판은 20 °C이므로 ①과 온도가 다릅니다."
  ],
  [
    "상태가 다를 때 밀도 칸을 비워 둔 이유를 설명해 보세요.",
    "④는 액체이고 밀도는 미제공입니다. 기체 상태인 ①이나 ③의 수치를 대신 쓸 수 없습니다. ‘미제공’과 0은 뜻이 다릅니다."
  ],
  [
    "1기압에서 녹는점보다 높은 물질이 끓는점보다 높으면 (    ), 낮으면 (    ) 상태입니다.",
    "이 표의 1기압 조건에서는 끓는점보다 높으면 기체, 녹는점과 끓는점 사이면 액체입니다. 프로판의 끓는점은 −42 °C이므로 ㉠ −50 °C는 액체, ㉡ 20 °C는 기체입니다."
  ],
  [
    "표의 빈칸에 임의로 특성을 넣으면 무엇이 달라질까요?",
    "자료에 없는 특성을 확인된 사실처럼 보이게 합니다. 모아 액체 카드의 문구를 누리의 빈칸에 옮기지 말고 해당 자료가 없다는 점을 적습니다."
  ],
  [
    "뜻을 짝지으세요: 가연성 · 조연성 · 불연성 ↔ 가 타지 않고 돕지 않는다 · 나 스스로 탄다 · 다 타는 것을 돕는다",
    "가연성은 나, 조연성은 다, 불연성은 가입니다. 스스로 타는 것과 다른 물질이 타도록 돕는 것은 다릅니다. 연소성만으로 독성 여부를 판단하지 않습니다."
  ],
  [
    "다른 사람이 같은 두 행을 다시 찾을 수 있게 무엇을 남길까요?",
    "행 번호 ①과 ②, 물질명, 기체, 20 °C, 절대압력 100 kPa, 단위 kg/m³를 남깁니다. 같은 조건의 값은 모아 1.20, 누리 1.80입니다. 문구 하나로 모든 성질이 같다고 볼 수 없습니다."
  ],
  [
    "비중(공기 = 1) = 분자량 ÷ (   ). 비중이 1보다 크면 공기보다 (    ).",
    "이 예에서 공기의 평균 분자량은 약 29입니다. 같은 온도와 압력에서 공기보다 무거우면 비중이 1보다 큽니다. 예를 들어 프로판의 비중은 약 44 ÷ 29 = 1.52입니다."
  ]
];
  for (const [i, stage] of stages.entries()) {
    const demo = stage.querySelector('.wk-ex');
    const reference = stage.querySelector('.wk-ref');
    const visual = reference || stage.querySelector('.gas-stage-evidence');
    const first = stage.querySelector('h3');
    if (first && visual) first.after(visual);
    if (demo && reference) {
      const week = Number(stage.dataset.week);
      const cap = reference.querySelector('.hd-cap');
      const explanation = reference.querySelector('p:not(.hd-cap)');
      const headers = reference.querySelectorAll('table thead tr:first-child th');
      const teaching = document.createElement('details');
      teaching.className = 'gas-model';
      teaching.innerHTML = '<summary>교사 시범과 풀이</summary>';
      if (week === 1) {
        ['온도 (°C)', '절대압력 (kPa)', '밀도 (g/L)'].forEach((name, j) => { headers[3+j].textContent = name; });
      } else if (week === 2) {
        cap.textContent = '물성표 P-2 · 실제 물질 예시 · 모두 기체, 절대압력 101.3 kPa';
        const label = document.createElement('p');
        label.className = 'hd-cap';
        label.textContent = '수업 학습지 표 · 가상 물질, 절대압력 100 kPa';
        reference.querySelectorAll('table')[1].before(label);
      } else if (week === 3) {
        explanation.textContent = '관찰 기록은 모두 1기압이고 각 물질의 녹는점보다 높은 온도입니다.';
      } else if (week === 4) {
        headers[2].textContent = '독성 표시';
        const note = document.createElement('p');
        note.textContent = '‘없음’은 이 교육용 표의 독성 칸에 표시가 없다는 뜻입니다. 다른 위험이 없거나 안전하다는 뜻은 아닙니다.';
        cap.after(note);
        teaching.append(explanation);
        reference.querySelector('.hd-two').style.gridTemplateColumns = '1fr';
      } else if (week === 5) {
        cap.textContent = '분자량과 비중 · 공기를 1로 두고 같은 온도와 압력에서 비교합니다.';
        explanation.textContent = '그림의 ㉠은 바닥 쪽, ㉡은 천장 쪽입니다. 그림만으로 실제 가스의 분포를 단정할 수 없습니다.';
      }
      demo.before(teaching);
      teaching.append(demo);
    }
    const [question, reason] = checks[i];
    const label = stage.querySelector('.prompt');
    const row = label.closest('p') || label;
    const review = document.createElement('section');
    review.className = 'lesson-recap';
    review.innerHTML = '<details><summary>같이 복습하자</summary><p class="prompt"></p><details><summary>근거 보기</summary><p></p></details></details>';
    review.querySelector('.prompt').textContent = question;
    review.querySelector('details details p').textContent = reason;
    row.remove();
    stage.append(review);
  }
  css.textContent += '.lesson-recap{border:1px solid #8dc8bd;border-radius:.7rem;padding:.75rem 1rem;margin:1rem 0;background:#f3fcfa;color:#123942}.lesson-recap summary{cursor:pointer;font-weight:750;line-height:1.7;color:#005c56}.lesson-recap details details{border-top:1px solid #beded8;padding-top:.6rem}.lesson-recap p{font-size:1rem;line-height:1.65;color:#163841}.lesson-recap summary:focus-visible{outline:2px solid #08695e}';
  css.textContent += '.gas-model summary{cursor:pointer;font-weight:700;color:#185467;padding:.65rem;background:#ebf6fb;border-radius:.5rem}.gas-model p{line-height:1.6}.lesson-recap,.gas-model,.wk-ref{overflow-wrap:anywhere}#slide-activity-record .wk-ref table{width:100%!important;border-collapse:collapse}#slide-activity-record .wk-ref :is(th,td){padding:.18em .25em;border:1px solid #91a1ae}#slide-activity-record .wk-ref th{background:#eff5fa}#slide-activity-record .wk-ref svg{max-width:100%;height:auto}#slide-activity-record .wk-ref{overflow-x:auto} @media print{body.slide-activity-page #slide-activity-record .gssl{display:block!important;margin:1.5mm auto}body.slide-activity-page #slide-activity-record .gssl svg{display:block;max-height:47mm;margin:auto}#slide-activity-record .wk-ref{overflow:visible;font-size:10pt}#slide-activity-record .wk-ref p{margin:1.5mm 0}#slide-activity-record .wk-ref svg{max-height:41mm}#slide-activity-record .wk-ref :is(th,td){font-size:9.5pt}}';
  }
  const params = new URLSearchParams(location.search);
  function mountStage() {
    if (!window.SlideActivity || !box.isConnected) return;
    if (propertyLesson) box.querySelectorAll('article[hidden] .lesson-recap details[open],article[hidden] .gas-model[open]').forEach(el => { el.open = false; });
    const stage = stages.find(item => !item.hidden);
    if (!stage || stage.querySelector(':scope > .slide-activity-nav')) return;
    const idx = stages.indexOf(stage), week=+stage.dataset.week;
    const title=stage.querySelector('h3').textContent.trim(), question=stage.querySelector('.prompt').textContent.trim();
    const target = new URL(location.pathname, location.href);
    target.searchParams.set('slide', String(idx+1));target.hash='slides';
    const source = propertyLesson
      ? [...stage.querySelectorAll(':scope > .wk-ref,:scope > .gas-stage-evidence,:scope > figure')]
      : [...stage.children].filter(e=>!e.matches('h3,small,.slide-activity-nav,.wk-swipe'));
    const opened=window.SlideActivity.mount({
      title, source, questions:[question,propertyLesson ? '짝이 같은 근거를 찾을 수 있도록 표 이름과 행·열 또는 그림의 위치를 적으세요.' : '원자료에서 짝이 다시 찾을 수 있도록 행·사진 위치 또는 영상 시각을 기록하세요.'],
      items:[{label:propertyLesson && !stage.classList.contains('wk') ? '응용 · 이 주의 짝 실습·인쇄지' : '이 주의 짝 실습·인쇄지',url:'handout/class-w'+pad(week)+'.html'},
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
