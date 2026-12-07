/* 나눠서 저장: 타임라인이 길면 사건 블록 단위로 여러 장으로 나눕니다.
   - 비율 기준(9:16, 4:5, 1:1): 한 장의 높이가 (가로 × 비율)을 넘지 않을 만큼 사건을 담음
   - 개수 기준: 사건 N개씩
   사건 하나가 혼자서 한도를 넘으면 그 사건만 한 장에 둡니다(사건을 중간에서 자르지 않음). */
var Split = (function () {
  var $ = function (id) { return document.getElementById(id); };
  var RATIO = { '9:16': 16 / 9, '4:5': 5 / 4, '1:1': 1 };
  var state, onChange;

  function fits(stage, d, start, end, page, maxRatio) {
    var node = Render.build(d, { start: start, end: end, page: page, pages: 9 });
    stage.appendChild(node);
    var ok = node.offsetHeight <= node.offsetWidth * maxRatio + 1;
    stage.removeChild(node);
    return ok;
  }

  // 사건을 [start, end) 묶음들로 나눔
  function chunks(stage, d) {
    var n = d.events.length, out = [];
    if (state.splitRule === 'count') {
      var c = Math.max(1, state.splitCount | 0);
      for (var s = 0; s < n; s += c) out.push([s, Math.min(n, s + c)]);
      return out;
    }
    var r = RATIO[state.splitRule] || RATIO['9:16'];
    var start = 0;
    while (start < n) {
      var end = start + 1;
      while (end < n && fits(stage, d, start, end + 1, out.length + 1, r)) end++;
      out.push([start, end]);
      start = end;
    }
    return out;
  }

  // 미리보기에 그리고, 그린 장(요소)들을 돌려줌
  function draw(stage, d) {
    if (!state.split || d.events.length < 2) {
      stage.classList.remove('stage--pages');
      setInfo('');
      return Render.draw(stage, d);
    }
    stage.textContent = '';
    stage.classList.add('stage--pages');
    var list = chunks(stage, d);
    var nodes = list.map(function (c, i) {
      var node = Render.build(d, { start: c[0], end: c[1], page: i + 1, pages: list.length });
      stage.appendChild(node);
      return node;
    });
    setInfo(nodes.length > 1 ? nodes.length + '장으로 나뉘어요' : '한 장에 다 들어가요');
    return nodes;
  }

  function setInfo(t) { var i = $('split-info'); if (i) i.textContent = t; }

  function sync() {
    $('split-opts').hidden = !state.split;
    $('split-count-row').hidden = state.splitRule !== 'count';
    $('split-count').value = state.splitCount;
    $('split-count-val').textContent = state.splitCount + '개';
    Array.prototype.forEach.call(document.querySelectorAll('[data-split]'), function (b) {
      b.setAttribute('aria-pressed', String((b.dataset.split === 'on') === !!state.split));
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-rule]'), function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.rule === state.splitRule));
    });
  }

  function init(s, change) {
    state = s; onChange = change;
    if (state.split == null) state.split = false;
    if (!state.splitRule) state.splitRule = '9:16';
    if (!state.splitCount) state.splitCount = 3;

    Array.prototype.forEach.call(document.querySelectorAll('[data-split]'), function (b) {
      b.addEventListener('click', function () { state.split = b.dataset.split === 'on'; sync(); onChange(true); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-rule]'), function (b) {
      b.addEventListener('click', function () { state.splitRule = b.dataset.rule; sync(); onChange(true); });
    });
    $('split-count').addEventListener('input', function (e) {
      state.splitCount = +e.target.value; $('split-count-val').textContent = state.splitCount + '개'; onChange();
    });
    sync();
  }

  return { init: init, draw: draw };
})();
