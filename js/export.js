/* 타임라인을 PNG 이미지로 저장합니다. html2canvas 는 저장 버튼을 처음 누를 때 불러옵니다. */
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
      s.onerror = function () { loading = null; reject(new Error('이미지 도구를 불러오지 못했어요.')); };
      document.head.appendChild(s);
    });
    return loading;
  }

  function isMobile() {
    return /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent);
  }

  function toBlob(canvas) {
    return new Promise(function (r) { canvas.toBlob(r, 'image/png'); });
  }

  // node: 저장할 요소, name: 파일 이름, onImage(url, name): 미리보기 창 띄우기
  async function save(node, name, onImage) {
    var h2c = await load();
    if (document.fonts && document.fonts.ready) await document.fonts.ready;

    var scale = Math.min(3, Math.max(2, window.devicePixelRatio || 2));
    var canvas = await h2c(node, { scale: scale, backgroundColor: null, useCORS: true, logging: false });
    var blob = await toBlob(canvas);
    if (!blob) throw new Error('이미지를 만들지 못했어요.');

    // 모바일: 공유 시트(사진에 저장) 먼저 시도
    if (isMobile() && window.File && navigator.canShare) {
      var file = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'OOC 타임라인' });
          return;
        } catch (e) {
          if (e && e.name === 'AbortError') return; // 사용자가 닫음
        }
      }
    }
    onImage(URL.createObjectURL(blob), name);
  }

  return { save: save };
})();
