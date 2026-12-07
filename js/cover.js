/* 헤더 이미지: 고르기 → 자르기(드래그·확대·비율) → 배치/투명도 조절 */
var Cover = (function () {
  var $ = function (id) { return document.getElementById(id); };
  var OUT_W = 1200;          // 잘라낸 이미지 가로 크기(px)
  var MAX_SRC = 2400;        // 원본이 너무 크면 이 크기로 줄여서 다룸

  var state, onChange, toast;
  var original = null;       // 이번 접속에서 고른 원본(다시 자르기용, 저장 안 함)
  var img = null, ratio = 3, zoom = 1, x = 0, y = 0, base = 1;
  var pointers = {}, pinch = null, drag = null;

  /* ---------- 원본 읽기 ---------- */
  function readFile(file) {
    if (!file || !/^image\//.test(file.type)) { toast('이미지 파일을 골라 주세요'); return; }
    var fr = new FileReader();
    fr.onload = function () { shrink(fr.result, function (url) { original = url; openCrop(); }); };
    fr.onerror = function () { toast('이미지를 읽지 못했어요'); };
    fr.readAsDataURL(file);
  }
  function shrink(url, done) {
    var im = new Image();
    im.onload = function () {
      var s = Math.min(1, MAX_SRC / Math.max(im.naturalWidth, im.naturalHeight));
      if (s === 1) return done(url);
      var c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      done(c.toDataURL('image/png'));
    };
    im.onerror = function () { toast('지원하지 않는 이미지예요'); };
    im.src = url;
  }

  /* ---------- 자르기 창 ---------- */
  function frame() { return $('crop-frame'); }
  function openCrop() {
    ratio = state.coverRatio || 3;
    markRatio();
    $('crop').hidden = false;
    img = $('crop-img');
    img.onload = function () { zoom = 1; $('crop-zoom').value = 1; fit(true); };
    img.src = original;
  }
  function closeCrop() { $('crop').hidden = true; pointers = {}; pinch = drag = null; }

  function fit(center) {
    var f = frame();
    f.style.aspectRatio = String(ratio);
    var w = f.clientWidth, h = w / ratio;
    var nw = img.naturalWidth, nh = img.naturalHeight;
    if (!nw || !w) return;
    var prev = base * zoom;
    base = Math.max(w / nw, h / nh);
    var sc = base * zoom;
    if (center) { x = (w - nw * sc) / 2; y = (h - nh * sc) / 2; }
    else if (prev) { // 화면 가운데를 기준으로 확대/축소
      var cx = (w / 2 - x) / prev, cy = (h / 2 - y) / prev;
      x = w / 2 - cx * sc; y = h / 2 - cy * sc;
    }
    clamp(w, h, sc); paint(sc);
  }
  function clamp(w, h, sc) {
    x = Math.min(0, Math.max(w - img.naturalWidth * sc, x));
    y = Math.min(0, Math.max(h - img.naturalHeight * sc, y));
  }
  function paint(sc) {
    img.style.width = img.naturalWidth * sc + 'px';
    img.style.height = img.naturalHeight * sc + 'px';
    img.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  }
  function setZoom(z) {
    zoom = Math.max(1, Math.min(4, z)); $('crop-zoom').value = zoom; fit(false);
  }
  function markRatio() {
    Array.prototype.forEach.call(document.querySelectorAll('#crop [data-ratio]'), function (b) {
      b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.ratio - ratio) < 0.01));
    });
  }

  /* 드래그 · 두 손가락 확대 */
  function dist() {
    var p = Object.keys(pointers).map(function (k) { return pointers[k]; });
    return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
  }
  function down(e) {
    frame().setPointerCapture(e.pointerId);
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var n = Object.keys(pointers).length;
    if (n === 1) drag = { x: e.clientX - x, y: e.clientY - y };
    if (n === 2) { pinch = { d: dist(), z: zoom }; drag = null; }
  }
  function move(e) {
    if (!pointers[e.pointerId]) return;
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (pinch && Object.keys(pointers).length === 2) { setZoom(pinch.z * dist() / pinch.d); return; }
    if (!drag) return;
    var f = frame(), w = f.clientWidth, h = w / ratio, sc = base * zoom;
    x = e.clientX - drag.x; y = e.clientY - drag.y;
    clamp(w, h, sc); paint(sc);
  }
  function up(e) {
    delete pointers[e.pointerId];
    if (Object.keys(pointers).length < 2) pinch = null;
    var rest = Object.keys(pointers);
    drag = rest.length === 1 ? { x: pointers[rest[0]].x - x, y: pointers[rest[0]].y - y } : null;
  }

  function apply() {
    var f = frame(), w = f.clientWidth, h = w / ratio, sc = base * zoom;
    var c = document.createElement('canvas');
    c.width = OUT_W; c.height = Math.round(OUT_W / ratio);
    c.getContext('2d').drawImage(img, -x / sc, -y / sc, w / sc, h / sc, 0, 0, c.width, c.height);
    var png = /^data:image\/png/.test(original);
    state.cover = png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.9);
    state.coverRatio = ratio;
    closeCrop(); sync(); onChange(true);
  }

  /* ---------- 패널 컨트롤 ---------- */
  function sync() {
    var has = !!state.cover;
    $('cover-opts').hidden = !has;
    $('cover-remove').hidden = !has;
    $('cover-recrop').hidden = !(has && original);
    $('cover-pick').textContent = has ? '이미지 바꾸기' : '이미지 고르기';
    $('cover-opacity').value = state.coverOpacity;
    $('cover-opacity-val').textContent = state.coverOpacity + '%';
    Array.prototype.forEach.call(document.querySelectorAll('#cover-opts [data-mode]'), function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.mode === state.coverMode));
    });
  }

  function init(s, change, t) {
    state = s; onChange = change; toast = t;
    if (state.coverOpacity == null) state.coverOpacity = 35;
    if (!state.coverMode) state.coverMode = 'bg';

    $('cover-file').addEventListener('change', function (e) { readFile(e.target.files[0]); e.target.value = ''; });
    $('cover-recrop').addEventListener('click', function () { if (original) openCrop(); });
    $('cover-remove').addEventListener('click', function () { state.cover = ''; original = null; sync(); onChange(true); });
    $('cover-opacity').addEventListener('input', function (e) {
      state.coverOpacity = +e.target.value; $('cover-opacity-val').textContent = state.coverOpacity + '%'; onChange();
    });
    Array.prototype.forEach.call(document.querySelectorAll('#cover-opts [data-mode]'), function (b) {
      b.addEventListener('click', function () {
        state.coverMode = b.dataset.mode;
        state.coverOpacity = b.dataset.mode === 'banner' ? 100 : 35; // 배치를 바꾸면 알맞은 투명도로
        sync(); onChange(true);
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll('#crop [data-ratio]'), function (b) {
      b.addEventListener('click', function () { ratio = +b.dataset.ratio; markRatio(); zoom = 1; $('crop-zoom').value = 1; fit(true); });
    });
    $('crop-zoom').addEventListener('input', function (e) { setZoom(+e.target.value); });
    var f = frame();
    f.addEventListener('pointerdown', down);
    f.addEventListener('pointermove', move);
    f.addEventListener('pointerup', up);
    f.addEventListener('pointercancel', up);
    f.addEventListener('wheel', function (e) { e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.08 : 0.92)); }, { passive: false });
    $('crop-ok').addEventListener('click', apply);
    $('crop-cancel').addEventListener('click', closeCrop);
    window.addEventListener('resize', function () { if (!$('crop').hidden) fit(false); });

    sync();
  }

  return { init: init };
})();
