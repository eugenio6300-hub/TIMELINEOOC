/* 색 계산 도우미: 섞기, 밝기, 글자색 고르기 */
var Color = (function () {
  function norm(v) {
    v = String(v || '').trim().replace('#', '');
    if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) return null;
    if (v.length === 3) v = v.split('').map(function (c) { return c + c; }).join('');
    return '#' + v.toLowerCase();
  }

  function toRgb(hex) {
    var n = parseInt(norm(hex).slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function toHex(rgb) {
    return '#' + rgb.map(function (v) {
      var s = Math.max(0, Math.min(255, Math.round(v))).toString(16);
      return s.length === 1 ? '0' + s : s;
    }).join('');
  }

  // t=0 이면 a, t=1 이면 b
  function mix(a, b, t) {
    var A = toRgb(a), B = toRgb(b);
    return toHex(A.map(function (v, i) { return v + (B[i] - v) * t; }));
  }

  function lum(hex) {
    var c = toRgb(hex).map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }

  // 배경 위에서 더 잘 읽히는 글자색(검정/흰색)
  function ink(bg) {
    return lum(bg) > 0.179 ? '#18181b' : '#ffffff';
  }

  // 타임라인에 쓰는 CSS 변수 묶음
  function vars(p, s) {
    var sSoft = mix(s, '#ffffff', 0.55);
    return {
      '--p': p,
      '--s': s,
      '--p-soft': mix(p, '#ffffff', 0.82),
      '--p-faint': mix(p, '#ffffff', 0.92),
      '--p-deep': mix(p, '#000000', 0.3),
      '--s-soft': sSoft,
      '--s-deep': mix(s, '#000000', 0.18),
      '--on-p': ink(p),
      '--ink-s': ink(s),
      '--ink-ss': ink(sSoft)
    };
  }

  return { norm: norm, mix: mix, ink: ink, vars: vars };
})();
