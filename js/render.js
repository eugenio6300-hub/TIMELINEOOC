/* 사건 목록을 타임라인 화면으로 그립니다. (글자는 textContent 로 넣어 안전하게)
   나눠 저장할 때는 build(d, { start, end, page, pages }) 로 한 장씩 만듭니다. */
var Render = (function () {
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function cover(d) {
    var c = el('div', 'tl-cover');
    c.setAttribute('aria-hidden', 'true');
    c.style.backgroundImage = 'url("' + d.cover + '")';
    c.style.opacity = String(Math.max(0.05, Math.min(1, (d.coverOpacity || 35) / 100)));
    if (d.coverMode === 'banner') {
      c.classList.add('tl-cover--banner');
      c.style.paddingTop = (100 / (d.coverRatio || 3)) + '%';
    }
    return c;
  }

  function titleText(d) {
    return d.title || ((d.nameA || '이름') + ' & ' + (d.nameB || '이름'));
  }

  // 첫 장: 큰 머리
  function head(d) {
    var h = el('header', 'tl-head');
    if (d.cover) {
      h.appendChild(cover(d));
      if (d.coverMode !== 'banner') h.classList.add('has-cover');
    }
    h.appendChild(el('div', 'tl-kicker', 'OUR TIMELINE'));
    var t = el('h2', 'tl-title');
    if (d.title) {
      t.classList.add('tl-title--custom');
      t.textContent = d.title;
    } else {
      t.appendChild(el('span', 'tl-a', d.nameA || '이름'));
      t.appendChild(el('span', 'tl-amp', '&'));
      t.appendChild(el('span', 'tl-b', d.nameB || '이름'));
    }
    h.appendChild(t);
    if (d.title && (d.nameA || d.nameB)) {
      h.appendChild(el('div', 'tl-names', (d.nameA || '') + ' & ' + (d.nameB || '')));
    }
    h.appendChild(el('div', 'tl-sub', d.events.length + '개의 순간'));
    return h;
  }

  // 둘째 장부터: 작은 머리
  function miniHead(d, o) {
    var h = el('header', 'tl-head tl-head--mini');
    h.appendChild(el('span', 'tl-mini-title', titleText(d)));
    h.appendChild(el('span', 'tl-mini-page', o.page + ' / ' + o.pages));
    return h;
  }

  function item(ev, i, n, d) {
    var li = el('li', 'tl-item');
    var band = Color.mix(d.s, d.p, n > 1 ? i / (n - 1) : 1);
    li.style.setProperty('--band', band);
    li.style.setProperty('--band-on', Color.ink(band));

    var mk = el('div', 'tl-marker');
    mk.appendChild(el('span', 'tl-no', pad(i + 1)));
    li.appendChild(mk);

    var body = el('div', 'tl-body');
    body.appendChild(el('span', 'tl-date', ev.date));
    body.appendChild(el('h3', 'tl-name', ev.name));
    if (ev.summary) body.appendChild(el('p', 'tl-sum', ev.summary));
    li.appendChild(body);
    return li;
  }

  // d = { events, nameA, nameB, title, theme, p, s, cover, coverMode, coverOpacity, coverRatio }
  // o = { start, end, page, pages } (생략하면 전체 한 장)
  function build(d, o) {
    o = o || {};
    var n = d.events.length;
    var start = o.start || 0, end = o.end == null ? n : o.end;
    var page = o.page || 1, pages = o.pages || 1;

    var root = el('article', 'tl tl--' + d.theme + (page > 1 ? ' tl--cont' : ''));
    var v = Color.vars(d.p, d.s);
    Object.keys(v).forEach(function (k) { root.style.setProperty(k, v[k]); });

    root.appendChild(page === 1 ? head(d) : miniHead(d, { page: page, pages: pages }));
    var ol = el('ol', 'tl-list');
    for (var i = start; i < end; i++) ol.appendChild(item(d.events[i], i, n, d));
    root.appendChild(ol);

    var foot = 'made with OOC 타임라인';
    if (pages > 1) foot = page + ' / ' + pages + '  ·  ' + foot;
    root.appendChild(el('footer', 'tl-foot', foot));
    return root;
  }

  // 한 장 그리기 (나누기 없을 때)
  function draw(stage, d) {
    stage.textContent = '';
    if (!d.events.length) return [];
    var node = build(d);
    stage.appendChild(node);
    return [node];
  }

  return { draw: draw, build: build };
})();
