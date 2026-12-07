/* AI 결과물(# 사건 1 / 사건 이름: / 날짜: / 사건 요약:)을 읽어 사건 목록으로 바꿉니다. */
var Parser = (function () {
  var MAX = 10;

  // "# 사건 1", "## 사건 1", "[사건 1]", "사건 1:" 같은 머리줄
  var HEADER = /^[ \t]*(?:#+[ \t]*)?\[?[ \t]*사건[ \t]*\d+[ \t]*\]?[ \t]*[:：.]?[ \t]*$/m;
  var BULLET = '(?:^|\\n)[ \\t]*[-•·]?[ \\t]*';

  function field(chunk, label) {
    var re = new RegExp(BULLET + label + '[ \\t]*[:：][ \\t]*(.*)');
    var m = chunk.match(re);
    return m ? m[1].trim() : '';
  }

  function summary(chunk) {
    var re = new RegExp(BULLET + '사건[ \\t]*요약[ \\t]*[:：]([\\s\\S]*)');
    var m = chunk.match(re);
    if (!m) return '';
    return m[1]
      .replace(/\n[ \t]*(?:-{3,}|={3,}|\*{3,})[ \t]*(?=\n|$)/g, '') // 구분선 제거
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function parse(text) {
    var clean = String(text || '')
      .replace(/\r/g, '')
      .replace(/\*\*/g, '')
      .replace(/__/g, '');
    var parts = clean.split(HEADER).slice(1);
    var out = [];
    for (var i = 0; i < parts.length && out.length < MAX; i++) {
      var p = parts[i];
      var name = field(p, '사건[ \\t]*이름');
      var date = field(p, '날짜');
      var sum = summary(p);
      if (!name && !date && !sum) continue;
      out.push({ name: name || '이름 없는 사건', date: date, summary: sum });
    }
    return out;
  }

  function countHeaders(text) {
    var m = String(text || '').replace(/\*\*/g, '').match(new RegExp(HEADER.source, 'gm'));
    return m ? m.length : 0;
  }

  return { parse: parse, countHeaders: countHeaders, MAX: MAX };
})();
