/* 테마 목록과 추천 색 조합. 테마를 추가하려면 여기에 한 줄, css/themes.css 에 스타일을 더하세요. */
var Themes = {
  list: [
    { id: 'line',      name: '라인',     p: '#e11d48', s: '#fde4ea' },
    { id: 'card',      name: '카드',     p: '#7c3aed', s: '#e9e3fb' },
    { id: 'night',     name: '나이트',   p: '#a3e635', s: '#3f3f46' },
    { id: 'editorial', name: '에디토리얼', p: '#c2410c', s: '#f4f1ea' },
    { id: 'center',    name: '좌우 교차', p: '#0d9488', s: '#ccfbf1' },
    { id: 'diary',     name: '다이어리',  p: '#b45309', s: '#fdf3dc' },
    { id: 'band',      name: '그라데 밴드', p: '#4f46e5', s: '#dbe1ff' }
  ],

  palettes: [
    { name: '장미',   p: '#e11d48', s: '#fde4ea' },
    { name: '라벤더', p: '#7c3aed', s: '#ede9fe' },
    { name: '바다',   p: '#0369a1', s: '#dbeafe' },
    { name: '민트',   p: '#0d9488', s: '#ccfbf1' },
    { name: '노을',   p: '#ea580c', s: '#ffedd5' },
    { name: '숲',     p: '#15803d', s: '#dcfce7' },
    { name: '모노',   p: '#18181b', s: '#e4e4e7' },
    { name: '와인',   p: '#881337', s: '#f5e1e6' }
  ],

  get: function (id) {
    for (var i = 0; i < this.list.length; i++) if (this.list[i].id === id) return this.list[i];
    return this.list[0];
  }
};
