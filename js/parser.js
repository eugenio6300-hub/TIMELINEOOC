/* AI 결과물(# 사건 1 / 사건 이름: / 날짜: / 사건 요약:)을 읽어 사건 목록으로 바꿉니다.
   채팅 앱에서 복사하면 섞여 오는 특수 공백\u00B7보이지 않는 문자\u00B7전각 기호도 먼저 정리합니다. */
var Parser = (function () {
  var MAX = 10;
  var SP = '[ \\t]*';
  var LEAD = '(?:^|\\n)' + SP + '(?:[-\u2022\u00B7*]|\\d+[.)])?' + SP; // 줄 앞의 글머리표 허용

  var NAME = '사건' + SP + '이름|사건명|제목';
  var DATE = '날짜|일시|시기|시점|연도';
  var SUM = '사건' + SP + '요약|요약|내용|설명';

  // "# 사건 1", "## 사건 1", "[사건 1]", "사건 1:", "# 사건 1: 첫 만남" 같은 머리줄
  var HEADER = new RegExp('^' + SP + '(?:#+' + SP + ')?[\\[\u3010(]?' + SP + '사건' + SP + '(\\d+)' + SP +
    '[\\]\u3011)]?' + SP + '(?:[:.\\-\u2013\u2014]' + SP + '(.*?))?' + SP + '$', 'gm');
  var NAME_LINE = new RegExp('^' + SP + '(?:[-\u2022\u00B7*]|\\d+[.)])?' + SP + '(?:' + NAME + ')' + SP + ':', 'gm');

  function normalize(text) {
    return String(text || '')
      .replace(/\r\n?|\u2028|\u2029|\u0085/g, '\n')                       // 줄바꿈 통일
      .replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, '')                  // 보이지 않는 문자
      .replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, ' ')     // 특수 공백
      .replace(/\uFF03/g, '#').replace(/[\uFF1A\u2236]/g, ':')                          // 전각 기호
      .replace(/\*\*|__/g, '')                                            // 굵게 표시
      .replace(/^[ \t]*>[ \t]?/gm, '');                                   // 인용 표시
  }

  function field(chunk, labels) {
    var m = chunk.match(new RegExp(LEAD + '(?:' + labels + ')' + SP + ':' + SP + '(.*)'));
    return m ? m[1].trim() : '';
  }

  // 요약: 라벨 다음부터 끝까지 (다른 라벨 줄이 나오면 거기까지)
  function summary(chunk) {
    var m = new RegExp(LEAD + '(?:' + SUM + ')' + SP + ':').exec(chunk);
    if (!m) return '';
    var rest = chunk.slice(m.index + m[0].length);
    var stop = new RegExp('\\n' + SP + '(?:[-\u2022\u00B7*]|\\d+[.)])?' + SP + '(?:' + NAME + '|' + DATE + ')' + SP + ':').exec(rest);
    if (stop) rest = rest.slice(0, stop.index);
    return rest
      .replace(/\n[ \t]*(?:-{3,}|={3,}|\*{3,}|_{3,})[ \t]*(?=\n|$)/g, '') // 구분선 제거
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // 머리줄 위치로 덩어리 나누기 \u2192 [{ title, body }]
  function chunksByHeader(t) {
    var out = [], m, marks = [];
    HEADER.lastIndex = 0;
    while ((m = HEADER.exec(t))) marks.push({ at: m.index, end: m.index + m[0].length, title: (m[2] || '').trim() });
    for (var i = 0; i < marks.length; i++) {
      out.push({ title: marks[i].title, body: t.slice(marks[i].end, i + 1 < marks.length ? marks[i + 1].at : t.length) });
    }
    return out;
  }

  // 머리줄이 없을 때: "사건 이름:" 줄마다 나누기
  function chunksByName(t) {
    var out = [], m, marks = [];
    NAME_LINE.lastIndex = 0;
    while ((m = NAME_LINE.exec(t))) marks.push(m.index);
    for (var i = 0; i < marks.length; i++) out.push({ title: '', body: '\n' + t.slice(marks[i], marks[i + 1] || t.length) });
    return out;
  }

  function parse(text) {
    var t = normalize(text);
    var parts = chunksByHeader(t);
    if (!parts.length) parts = chunksByName(t);
    var out = [];
    for (var i = 0; i < parts.length && out.length < MAX; i++) {
      var body = '\n' + parts[i].body;
      var name = field(body, NAME) || parts[i].title;
      var date = field(body, DATE);
      var sum = summary(body);
      if (!name && !date && !sum) continue;
      out.push({ name: name || '이름 없는 사건', date: date, summary: sum });
    }
    return out;
  }

  function countHeaders(text) {
    var t = normalize(text);
    var n = chunksByHeader(t).length;
    return n || chunksByName(t).length;
  }

  return { parse: parse, countHeaders: countHeaders, normalize: normalize, MAX: MAX };
})();
