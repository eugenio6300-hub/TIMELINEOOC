/* 사건 목록을 타임라인 화면으로 그립니다. (글자는 textContent 로 넣어 안전하게) */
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
  function draw(stage, d) {
    stage.textContent = '';
    if (!d.events.length) return null;

    var root = el('article', 'tl tl--' + d.theme);
    var v = Color.vars(d.p, d.s);
    Object.keys(v).forEach(function (k) { root.style.setProperty(k, v[k]); });

    root.appendChild(head(d));
    var ol = el('ol', 'tl-list');
    d.events.forEach(function (ev, i) { ol.appendChild(item(ev, i, d.events.length, d)); });
    root.appendChild(ol);
    root.appendChild(el('footer', 'tl-foot', 'made with OOC 타임라인'));

    stage.appendChild(root);
    return root;
  }

  return { draw: draw };
})();
