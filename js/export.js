/* 타임라인을 PNG 이미지로 만듭니다. html2canvas 는 저장 버튼을 처음 누를 때 불러옵니다.
   만든 이미지는 blob(공유용)과 data 주소(미리보기·길게 눌러 저장·다운로드용) 두 가지로 돌려줍니다.
   ※ blob: 주소는 일부 폰 브라우저에서 "지원하지 않는 파일 형식"이 떠서 화면에는 data 주소를 씁니다. */
var Exporter = (function () {
  var SRC = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js';
  var loading = null;

  function load() {
    if (window.html2canvas) return Promise.resolve(window.html2canvas);
    if (loading) return loading;
    loading = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = SRC;
      s.onload = function () { resolve(window.html2canvas); };
      s.onerror = function () { loading = null; reject(new Error('이미지 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.')); };
      document.head.appendChild(s);
    });
    return loading;
  }

  function toBlob(canvas) {
    return new Promise(function (r) { canvas.toBlob(r, 'image/png'); });
  }

  // 카카오톡·인스타·페이스북·라인·네이버 앱 등 "앱 안 브라우저"인지
  function inApp() {
    return /KAKAOTALK|Instagram|FBAN|FBAV|Line\/|NAVER\(inapp|DaumApps|everytimeApp|Twitter|wv\)/i.test(navigator.userAgent);
  }
  function isMobile() {
    return /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent);
  }

  // 공유 창으로 사진 저장이 되는 환경인지
  function canShareFile(files) {
    try { return !!(isMobile() && navigator.canShare && navigator.canShare({ files: [].concat(files) })); }
    catch (e) { return false; }
  }

  // node 를 이미지로 → { blob, file, dataUrl, name }
  async function make(node, name) {
    var h2c = await load();
    if (document.fonts && document.fonts.ready) await document.fonts.ready;

    var scale = Math.min(3, Math.max(2, window.devicePixelRatio || 2));
    var canvas = await h2c(node, { scale: scale, backgroundColor: null, useCORS: true, logging: false });
    var blob = await toBlob(canvas);
    if (!blob) throw new Error('이미지를 만들지 못했어요.');
    var file = window.File ? new File([blob], name, { type: 'image/png' }) : null;
    return { blob: blob, file: file, dataUrl: canvas.toDataURL('image/png'), name: name };
  }

  // 버튼을 새로 누른 순간에 불러야 합니다(폰 브라우저 규칙)
  async function share(results) {
    var files = [].concat(results).map(function (r) { return r.file; });
    await navigator.share({ files: files, title: 'OOC 타임라인' });
  }

  // 앱 안 브라우저 → 크롬/기본 브라우저로 열기 (안 되면 false)
  function openExternal() {
    var ua = navigator.userAgent, url = location.href;
    if (/KAKAOTALK/i.test(ua)) { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url); return true; }
    if (/Android/i.test(ua)) {
      location.href = 'intent://' + url.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end';
      return true;
    }
    return false; // 아이폰의 다른 앱은 직접 "Safari로 열기"를 눌러야 함
  }

  return { make: make, share: share, canShareFile: canShareFile, inApp: inApp, isMobile: isMobile, openExternal: openExternal };
})();
