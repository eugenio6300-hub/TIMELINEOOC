/* 화면 연결: 입력 → 해석 → 그리기, 설정 저장(브라우저에만 저장) */
(function () {
  var KEY = 'ooc-timeline-v1';
  var $ = function (id) { return document.getElementById(id); };

  var SAMPLE = [
    '# 사건 1', '사건 이름: 서윤의 전학', '날짜: 2014년 봄',
    '사건 요약: 아버지의 발령으로 서윤은 낯선 바닷가 도시로 전학을 온다. 아무도 모르는 곳에서 혼자 지내는 법을 배운다.', '',
    '# 사건 2', '사건 이름: 도현의 부상', '날짜: 2016년 여름',
    '사건 요약: 촉망받던 수영 선수였던 도현은 어깨 부상으로 선수 생활을 그만둔다.', '',
    '# 사건 3', '사건 이름: 첫 만남', '날짜: 2017년 3월',
    '사건 요약: 같은 대학 사진 동아리에서 두 사람이 처음 마주친다. 첫인상은 그리 좋지 않았다.', '',
    '# 사건 4', '사건 이름: 비 오는 날의 출사', '날짜: 2017년 6월',
    '사건 요약: 갑작스러운 비로 둘만 버스 정류장에 남는다. 처음으로 긴 대화를 나눈다.', '',
    '# 사건 5', '사건 이름: 엇갈린 선택', '날짜: 2019년 겨울',
    '사건 요약: 서윤의 유학 결정으로 두 사람은 아무 말도 하지 못한 채 멀어진다.', '',
    '# 사건 6', '사건 이름: 재회', '날짜: 2022년 가을',
    '사건 요약: 귀국한 서윤과 도현이 전시회장에서 우연히 다시 만난다.', '',
    '# 사건 7', '사건 이름: 고백', '날짜: 2023년 봄',
    '사건 요약: 처음 대화를 나눴던 그 정류장에서 도현이 마음을 전한다.'
  ].join('\n');

  var state = {
    text: '', nameA: '', nameB: '', title: '', theme: 'line', p: '#e11d48', s: '#fde4ea',
    cover: '', coverMode: 'bg', coverOpacity: 35, coverRatio: 3,
    split: false, splitRule: '9:16', splitCount: 3
  };
  var current = []; // 지금 그려진 타임라인 장(요소)들

  function load() {
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved) Object.keys(state).forEach(function (k) { if (saved[k] != null) state[k] = saved[k]; });
    } catch (e) { /* 저장소를 못 쓰는 환경이면 무시 */ }
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { // 저장 공간이 모자라면 이미지만 빼고 저장
      try {
        var lite = Object.assign({}, state, { cover: '' });
        localStorage.setItem(KEY, JSON.stringify(lite));
      } catch (e2) { }
    }
  }

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 2200);
  }

  /* ---------- 그리기 ---------- */
  var timer = null;
  function update(now) {
    clearTimeout(timer);
    timer = setTimeout(draw, now ? 0 : 120);
    persist();
  }
  function draw() {
    var events = Parser.parse(state.text);
    var headers = Parser.countHeaders(state.text);
    var st = $('status');
    if (!state.text.trim()) st.textContent = '결과물을 붙여넣어 주세요';
    else if (!events.length) st.textContent = '사건을 찾지 못했어요. "# 사건 1" 형식인지 확인해 주세요';
    else st.textContent = '인식된 사건 ' + events.length + '개' + (headers > Parser.MAX ? ' (10개까지만 표시)' : '');
    $('empty').hidden = events.length > 0;
    current = Split.draw($('stage'), {
      events: events, nameA: state.nameA.trim(), nameB: state.nameB.trim(),
      title: state.title.trim(), theme: state.theme, p: state.p, s: state.s,
      cover: state.cover, coverMode: state.coverMode, coverOpacity: state.coverOpacity, coverRatio: state.coverRatio
    });
  }

  /* ---------- 테마 · 색 ---------- */
  function swatch(p, s) {
    var w = document.createElement('span'); w.className = 'swatch'; w.setAttribute('aria-hidden', 'true');
    [p, s].forEach(function (c) { var d = document.createElement('span'); d.style.background = c; w.appendChild(d); });
    return w;
  }
  function buildThemes() {
    var box = $('theme-list'); box.textContent = '';
    Themes.list.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'theme-btn'; b.dataset.id = t.id;
      b.setAttribute('aria-pressed', String(state.theme === t.id));
      b.appendChild(swatch(t.p, t.s));
      b.appendChild(document.createTextNode(t.name));
      b.addEventListener('click', function () {
        state.theme = t.id; setColors(t.p, t.s); markThemes(); update(true);
      });
      box.appendChild(b);
    });
  }
  function markThemes() {
    Array.prototype.forEach.call(document.querySelectorAll('.theme-btn'), function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.id === state.theme));
    });
  }
  function buildPalettes() {
    var box = $('palette-list'); box.textContent = '';
    Themes.palettes.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'palette-btn';
      b.appendChild(swatch(c.p, c.s));
      b.appendChild(document.createTextNode(c.name));
      b.addEventListener('click', function () { setColors(c.p, c.s); update(true); });
      box.appendChild(b);
    });
  }
  function setColors(p, s) {
    state.p = p; state.s = s;
    $('color-p').value = p; $('hex-p').value = p;
    $('color-s').value = s; $('hex-s').value = s;
  }
  function bindColor(which) {
    var pick = $('color-' + which), hex = $('hex-' + which);
    pick.addEventListener('input', function () { state[which] = pick.value; hex.value = pick.value; update(); });
    hex.addEventListener('input', function () {
      var v = Color.norm(hex.value);
      if (v) { state[which] = v; pick.value = v; update(); }
    });
    hex.addEventListener('blur', function () { hex.value = state[which]; });
  }

  /* ---------- 저장 ---------- */
  function fileName() {
    var base = (state.title || [state.nameA, state.nameB].filter(Boolean).join('-') || 'timeline')
      .replace(/[^\w가-힣ㄱ-ㅎㅏ-ㅣ -]/g, '').trim().replace(/\s+/g, '_');
    return (base || 'timeline') + '_타임라인.png';
  }
  var made = []; // 마지막으로 만든 이미지들
  async function saveImage() {
    if (!current.length) { toast('먼저 결과물을 붙여넣어 주세요'); return; }
    var btns = [$('btn-save'), $('m-save')];
    btns.forEach(function (b) { b.disabled = true; b.dataset.label = b.textContent; });
    try {
      var base = fileName().replace(/\.png$/, ''), list = [];
      for (var i = 0; i < current.length; i++) {
        btns.forEach(function (b) { b.textContent = current.length > 1 ? '만드는 중 ' + (i + 1) + '/' + current.length : '만드는 중…'; });
        var name = current.length > 1 ? base + '_' + (i + 1) + '.png' : base + '.png';
        list.push(await Exporter.make(current[i], name));
      }
      made = list;
      openModal(list);
    } catch (e) {
      toast(e.message || '저장하지 못했어요');
    } finally {
      btns.forEach(function (b) { b.disabled = false; b.textContent = b.dataset.label; });
    }
  }
  function openModal(list) {
    var files = list.map(function (r) { return r.file; }).filter(Boolean);
    var share = files.length === list.length && Exporter.canShareFile(files);
    var inApp = Exporter.inApp(), many = list.length > 1;
    var box = $('modal-list'); box.textContent = '';
    list.forEach(function (r, i) {
      var fig = document.createElement('figure'); fig.className = 'modal__item';
      var img = document.createElement('img');
      img.className = 'modal__img'; img.src = r.dataUrl; img.alt = '타임라인 이미지 ' + (i + 1);
      fig.appendChild(img);
      if (many) {
        var cap = document.createElement('figcaption'); cap.className = 'modal__cap';
        cap.appendChild(document.createTextNode((i + 1) + ' / ' + list.length));
        if (!Exporter.isMobile()) {
          var a = document.createElement('a'); a.href = r.dataUrl; a.download = r.name; a.textContent = '이 장만 받기';
          cap.appendChild(a);
        }
        fig.appendChild(cap);
      }
      box.appendChild(fig);
    });
    $('modal-title').textContent = many ? '이미지 ' + list.length + '장이 준비됐어요' : '이미지가 준비됐어요';
    $('modal-share').hidden = !share;
    $('modal-share').textContent = many ? list.length + '장 모두 사진에 저장 · 공유' : '사진에 저장 · 공유';
    $('modal-dl').hidden = share;
    $('modal-dl').textContent = many ? list.length + '장 모두 다운로드' : '다운로드';
    $('modal-hint').textContent = Exporter.isMobile()
      ? (share ? '공유 버튼을 누른 뒤 "이미지 저장"을 고르세요. 이미지를 하나씩 길게 눌러도 돼요.' : '이미지를 하나씩 길게 눌러 "이미지 저장"을 고르세요.')
      : (many ? '"모두 다운로드"를 누르면 순서대로 받아져요. 여러 파일 다운로드를 허용해 주세요.' : '다운로드 버튼으로 PNG 파일을 받을 수 있어요.');
    $('inapp-note').hidden = !inApp;
    if (inApp && /iPhone|iPad|iPod/i.test(navigator.userAgent) && !/KAKAOTALK/i.test(navigator.userAgent)) {
      $('inapp-text').textContent = '오른쪽 아래(또는 위) 메뉴에서 "Safari로 열기"를 누른 뒤 저장해 주세요.';
      $('btn-external').hidden = true;
    }
    $('modal').hidden = false;
    (share ? $('modal-share') : $('modal-close')).focus();
  }
  async function shareImage() {
    if (!made.length) return;
    try { await Exporter.share(made); }
    catch (e) {
      if (e && e.name === 'AbortError') return; // 사용자가 닫음
      toast('공유 창을 열지 못했어요. 이미지를 길게 눌러 저장해 주세요');
    }
  }
  function downloadAll() {
    made.forEach(function (r, i) {
      setTimeout(function () {
        var a = document.createElement('a'); a.href = r.dataUrl; a.download = r.name;
        document.body.appendChild(a); a.click(); a.remove();
      }, i * 400);
    });
  }
  function closeModal() {
    $('modal').hidden = true;
    $('modal-list').textContent = '';
  }

  /* ---------- 시작 ---------- */
  function init() {
    load();
    $('ooc').value = state.text;
    $('name-a').value = state.nameA; $('name-b').value = state.nameB; $('title').value = state.title;
    buildThemes(); buildPalettes(); setColors(state.p, state.s); bindColor('p'); bindColor('s');
    Cover.init(state, update, toast);
    Split.init(state, update);

    $('ooc').addEventListener('input', function (e) { state.text = e.target.value; update(); });
    [['name-a', 'nameA'], ['name-b', 'nameB'], ['title', 'title']].forEach(function (x) {
      $(x[0]).addEventListener('input', function (e) { state[x[1]] = e.target.value; update(); });
    });

    $('btn-sample').addEventListener('click', function () {
      state.text = SAMPLE; $('ooc').value = SAMPLE;
      if (!state.nameA && !state.nameB) { state.nameA = '서윤'; state.nameB = '도현'; $('name-a').value = '서윤'; $('name-b').value = '도현'; }
      update(true);
    });
    $('btn-clear').addEventListener('click', function () { state.text = ''; $('ooc').value = ''; $('ooc').focus(); update(true); });
    $('btn-paste').addEventListener('click', async function () {
      try {
        var t = await navigator.clipboard.readText();
        if (!t || !t.trim()) { toast('복사된 글이 없어요. AI 답변을 먼저 복사해 주세요'); return; }
        state.text = t; $('ooc').value = t; update(true);
        var n = Parser.parse(t).length;
        toast(n ? '사건 ' + n + '개를 읽었어요' : '붙여넣었지만 사건을 찾지 못했어요');
      } catch (e) { toast('입력칸을 길게 눌러 직접 붙여넣어 주세요'); $('ooc').focus(); }
    });
    $('btn-copy-ooc').addEventListener('click', async function () {
      try { await navigator.clipboard.writeText($('ooc-prompt').textContent); toast('OOC 문구를 복사했어요'); }
      catch (e) { toast('복사하지 못했어요. 직접 선택해 복사해 주세요'); }
    });
    $('btn-reset-color').addEventListener('click', function () { var t = Themes.get(state.theme); setColors(t.p, t.s); update(true); });

    $('btn-save').addEventListener('click', saveImage);
    $('m-save').addEventListener('click', saveImage);
    $('m-preview').addEventListener('click', function () { $('preview').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    $('modal-close').addEventListener('click', closeModal);
    $('modal-share').addEventListener('click', shareImage);
    $('modal-dl').addEventListener('click', downloadAll);
    $('btn-external').addEventListener('click', function () {
      if (!Exporter.openExternal()) toast('메뉴에서 "다른 브라우저로 열기"를 눌러 주세요');
    });
    $('modal').addEventListener('click', function (e) { if (e.target === $('modal')) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('modal').hidden) closeModal(); });

    draw();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
