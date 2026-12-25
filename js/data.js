/* data.js — icons + static game data (weapons, passives, evos, hulls, sectors) */
(function (global) {
  'use strict';

  const S = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
  const ZICON = {
    /* weapons */
    plasma: `<path d="M2 13h13l4-2.5"/><path d="M15 13l-2.5 4.5"/><path d="M2 13l1.5-4h6l1 4"/><path d="M5 9V6.5h4"/><circle cx="15" cy="10.5" r="1.1" fill="currentColor" stroke="none"/>`,
    shotgun: `<path d="M3 14h13l5-2"/><path d="M16 14l-2.5 4"/><path d="M3 14l1.5-4.5h7l1 4.5"/><path d="M4 9.5V7h4"/><path d="M19 9l2-2M21 12l-2 1"/>`,
    blade: `<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="6.8" stroke-dasharray="2.2 2.4"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.9 1.9M16.8 16.8l1.9 1.9M18.7 5.3l-1.9 1.9M7.2 16.8l-1.9 1.9"/>`,
    boomerang: `<path d="M4.5 5c0 8 5.5 13.5 13.5 13.5l2-4.2c-4.8 0-8.3-3.5-8.3-8.3z"/><path d="M9 9l4.5 4.5" opacity=".6"/>`,
    napalm: `<path d="M12 2.5c2.2 4.2 5.5 5.6 5.5 10a5.5 5.5 0 0 1-11 0c0-2.2 1-3.6 2.2-4.6 0 2 1 3.2 2 3.4 0-3.2.3-5.8 1.3-8.8z"/><path d="M12 18.5a2.6 2.6 0 0 1-2.4-2.6c0-1.3.9-2 2.4-3.4 1.5 1.4 2.4 2.1 2.4 3.4a2.6 2.6 0 0 1-2.4 2.6z" fill="currentColor" stroke="none" opacity=".55"/>`,
    tesla: `<path d="M13.5 2L5.5 13.5h4.8L9 22l8.5-12h-5z"/>`,
    drone: `<circle cx="12" cy="12" r="2.8"/><path d="M9.6 9.6L5 5M14.4 9.6L19 5M9.6 14.4L5 19M14.4 14.4L19 19"/><circle cx="4.5" cy="4.5" r="1.7"/><circle cx="19.5" cy="4.5" r="1.7"/><circle cx="4.5" cy="19.5" r="1.7"/><circle cx="19.5" cy="19.5" r="1.7"/>`,
    hammer: `<path d="M13.5 3.5l7 7-2.4 2.4-7-7z"/><path d="M12 8.5L3.5 17l3.5 3.5L15.5 12"/><path d="M3 21l2-2"/>`,
    railgun: `<path d="M2.5 12h19"/><path d="M16.5 7.5L21.5 12l-5 4.5"/><path d="M6.5 12l2.2-3.2M6.5 12l2.2 3.2"/><path d="M2.5 12l2.5-3h4v6h-4z" opacity=".45" fill="currentColor" stroke="none"/>`,
    missile: `<path d="M21.5 2.5c-5 0-8.8 1.8-11.8 5.8l-3.2.9-2 4 5-1 1 5 4-2 .9-3.2c4-3 5.8-6.8 5.8-11.8z"/><path d="M14.5 9.5l3-3"/><circle cx="15.5" cy="8.5" r="1" fill="currentColor" stroke="none"/>`,
    cryo: `<path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17"/><path d="M12 5.5L9.7 3.8M12 5.5l2.3-1.7M12 18.5l-2.3 1.7M12 18.5l2.3 1.7M5.6 9.2L5.2 6.4M8.2 10.7l-2.6-.8M18.4 14.8l.4 2.8M15.8 13.3l2.6.8M18.4 9.2l.4-2.8M15.8 10.7l2.6-.8M5.6 14.8l-.4 2.8M8.2 13.3l-2.6.8"/>`,
    blackhole: `<circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(-25 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(35 12 12)" opacity=".55"/><path d="M19 6l1.5-2.5M20.5 11l2.2-.5" opacity=".7"/>`,
    /* passives */
    powder: `<path d="M12 2.8l2 3.6h-4z"/><circle cx="12" cy="14" r="6.3"/><path d="M12 10.5v7M8.8 14h6.4"/>`,
    mag: `<rect x="6.5" y="4" width="7" height="16" rx="1.6"/><path d="M9 8h2M9 12h2M9 16h2"/><path d="M16.5 7l2 2-2 2M18.5 9h-3M16.5 14l2 2-2 2M18.5 16h-3"/>`,
    booster: `<path d="M12 3l6 6.5h-3.4v4.5H9.4V9.5H6z"/><path d="M8 18.5c1 1 2.5 1.5 4 1.5s3-.5 4-1.5M9.5 21.3h5" opacity=".7"/>`,
    coil: `<path d="M6.5 4v8a5.5 5.5 0 0 0 11 0V4h-3.8v8a1.7 1.7 0 0 1-3.4 0V4z"/><path d="M6.5 7.5h3.8M13.7 7.5h3.8"/>`,
    warhead: `<path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4"/>`,
    armor: `<path d="M12 2.8l7.2 2.8v6.2c0 4.2-3 7.4-7.2 9.4-4.2-2-7.2-5.2-7.2-9.4V5.6z"/><path d="M8.8 12l2.2 2.2 4.2-4.4"/>`,
    medkit: `<rect x="3" y="6.8" width="18" height="13.2" rx="2.2"/><path d="M12 10v7M8.5 13.5h7M9 6.8V4.5h6v2.3"/>`,
    coolant: `<circle cx="12" cy="12" r="2"/><path d="M12 10c0-4.2 1.2-6.2 4.2-6.2 1 2-.2 5.2-4.2 6.2zM14 12c4.2 0 6.2 1.2 6.2 4.2-2 1-5.2-.2-6.2-4.2zM12 14c0 4.2-1.2 6.2-4.2 6.2-1-2 .2-5.2 4.2-6.2zM10 12c-4.2 0-6.2-1.2-6.2-4.2 2-1 5.2.2 6.2 4.2z"/>`,
    dice: `<rect x="4" y="4" width="16" height="16" rx="3.2"/><circle cx="8.6" cy="8.6" r="1.3" fill="currentColor" stroke="none"/><circle cx="15.4" cy="8.6" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="8.6" cy="15.4" r="1.3" fill="currentColor" stroke="none"/><circle cx="15.4" cy="15.4" r="1.3" fill="currentColor" stroke="none"/>`,
    battery: `<rect x="7" y="4.5" width="10" height="16.5" rx="2"/><path d="M10 2.5h4v2h-4z"/><path d="M13 7.5l-3.6 4.6h2.9l-1 4.4 4-5.4h-2.9z" fill="currentColor" stroke="none"/>`,
    cryo_core: `<circle cx="12" cy="12" r="8.2"/><path d="M12 6v12M7 9l10 6M17 9L7 15"/><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/>`,
    grav: `<circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="9" ry="3.6"/><path d="M4 5.5l2.8 2.2M20 5.5l-2.8 2.2M4 18.5l2.8-2.2M20 18.5l-2.8-2.2" opacity=".7"/>`,
    /* ui */
    skull: `<path d="M12 2.8a8 8 0 0 0-8 7.8c0 2.8 1.4 4.8 3.8 5.8v3.8h8.4v-3.8c2.4-1 3.8-3 3.8-5.8a8 8 0 0 0-8-7.8z" fill="currentColor" stroke="none"/><circle cx="9" cy="10.6" r="2" fill="#0c1829"/><circle cx="15" cy="10.6" r="2" fill="#0c1829"/><path d="M10.5 15.5h3" stroke="#0c1829" stroke-width="1.4"/>`,
    coin: `<circle cx="12" cy="12" r="8.5" fill="currentColor" stroke="none" opacity=".92"/><path d="M12 6.5l4.5 2.6v5.8L12 17.5l-4.5-2.6V9.1z" fill="none" stroke="#0c1829" stroke-width="1.5"/>`,
    core: `<path d="M12 2.5l7 6.5-7 12.5L5 9z" fill="currentColor" stroke="none"/><path d="M5 9h14M12 2.5L9 9l3 12.5M12 2.5L15 9l-3 12.5" stroke="#0c1829" stroke-width="1.1" fill="none" opacity=".7"/>`,
    clock: `<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.4 2"/>`,
    pause: `<rect x="6.5" y="5" width="3.8" height="14" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.7" y="5" width="3.8" height="14" rx="1.2" fill="currentColor" stroke="none"/>`,
    lock: `<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15.5" r="1.4" fill="currentColor" stroke="none"/>`,
    reroll: `<path d="M4 12a8 8 0 0 1 13.6-5.7L20 8.6"/><path d="M20 3.5v5.1h-5.1"/><path d="M20 12a8 8 0 0 1-13.6 5.7L4 15.4"/><path d="M4 20.5v-5.1h5.1"/>`,
    star: `<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="currentColor" stroke="none"/>`,
    heart: `<path d="M12 20.5S3.5 15.2 3.5 9.2a4.6 4.6 0 0 1 8.5-2.4 4.6 4.6 0 0 1 8.5 2.4c0 6-8.5 11.3-8.5 11.3z"/>`,
    wing: `<path d="M3 16c5-1 9-4 13-10 1 6-2 11-8 12.5L5 19z"/><path d="M6 17.5l3-3M10 15.5l2-2.5" opacity=".7"/>`,
    target: `<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>`,
    heart2: `<path d="M12 20.5S3.5 15.2 3.5 9.2a4.6 4.6 0 0 1 8.5-2.4 4.6 4.6 0 0 1 8.5 2.4c0 6-8.5 11.3-8.5 11.3z"/>`,
    /* hull icons */
    h_vanguard: `<circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="8.2" stroke-dasharray="3 2.6"/><path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6" stroke-width="2.2"/>`,
    h_stormwing: `<path d="M21 12L3 4.5l4 7.5-4 7.5z" fill="currentColor" stroke="none"/><path d="M9 12h7" stroke="#0c1829"/>`,
    h_valkyrie: `<circle cx="12" cy="12" r="8.4" stroke-width="2.6"/><circle cx="12" cy="12" r="3.6" fill="currentColor" stroke="none"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>`,
    h_phantom: `<path d="M12 3l8.5 9-8.5 9L3.5 12z"/><path d="M12 7.5L15.5 12 12 16.5 8.5 12z" fill="currentColor" stroke="none"/>`,
    h_glacier: `<path d="M12 2.6l8.2 4.8v9.2L12 21.4 3.8 16.6V7.4z"/><path d="M12 6.5v11M7 9.4l10 5.2M17 9.4L7 14.6"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/>`,
    h_tempest: `<path d="M3 12h18"/><path d="M15.5 7l5 5-5 5"/><path d="M8.5 6L5 9l3.5 3M8.5 12L5 15l3.5 3" opacity=".75"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>`,
    h_inferno: `<path d="M12 2.5c2.4 4.4 5.9 5.8 5.9 10.2a5.9 5.9 0 0 1-11.8 0c0-2.3 1.1-3.9 2.5-5.1.2 2.2 1.2 3.3 2.2 3.7.1-3.3.7-6 1.2-8.8z"/><path d="M12 18.3a2.5 2.5 0 0 1-2.3-2.5c0-1.3.8-1.9 2.3-3.3 1.5 1.4 2.3 2 2.3 3.3a2.5 2.5 0 0 1-2.3 2.5z" fill="currentColor" stroke="none" opacity=".6"/>`,
    h_eclipse: `<path d="M15.6 4.2a8.4 8.4 0 1 0 4.2 11.4A6.9 6.9 0 0 1 15.6 4.2z" fill="currentColor" stroke="none"/><circle cx="17.6" cy="6.6" r="1.3" fill="currentColor" stroke="none"/><circle cx="20" cy="10.2" r="1.1" fill="currentColor" stroke="none"/>`,
    h_overlord: `<path d="M4 17l1.8-8.5 4.2 4.2L12 4.5l2 8.2 4.2-4.2L20 17z"/><path d="M5 20h14"/><circle cx="12" cy="13.6" r="1.4" fill="currentColor" stroke="none"/>`,
    h_solaris: `<circle cx="12" cy="12" r="4.4" fill="currentColor" stroke="none"/><path d="M12 2.4v3.1M12 18.5v3.1M2.4 12h3.1M18.5 12h3.1M5.2 5.2l2.2 2.2M16.6 16.6l2.2 2.2M18.8 5.2l-2.2 2.2M7.4 16.6l-2.2 2.2"/>`,
    h_seraphim: `<circle cx="12" cy="5.2" r="2.6"/><path d="M12 9.2V21M12 11.2C9.2 7.4 5.4 7.2 3 9.2c2 1.8 4.6 3 7.2 3.6-2.8 1-4.8 2.8-5.8 5 2.4-.2 5.6-1.4 7.6-3.2M12 11.2c2.8-3.8 6.6-4 9-2-2 1.8-4.6 3-7.2 3.6 2.8 1 4.8 2.8 5.8 5-2.4-.2-5.6-1.4-7.6-3.2"/>`,
    h_omega: `<path d="M7.2 5.6a8.2 8.2 0 1 0 9.6 0"/><path d="M5.5 18.8h13"/>`,
    /* v2 — content icons */
    drone_attack: `<path d="M12 2.5l8 6.5-8 5-8-5z" fill="currentColor" stroke="none"/><path d="M12 14v4.5M8 21h8"/><circle cx="12" cy="8.8" r="1.8" fill="#0c1829" stroke="none"/>`,
    drone_defense: `<path d="M12 2.8l7.5 3v6c0 4.2-3.1 7.6-7.5 9.4-4.4-1.8-7.5-5.2-7.5-9.4v-6z"/><path d="M8.4 12l2.4 2.4 4.8-5"/>`,
    drone_heal: `<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M7.5 12h9"/>`,
    drone_collect: `<path d="M4 13a8 8 0 0 1 14-5.2L20 9.5"/><path d="M20 4.5v5h-5"/><circle cx="11" cy="14" r="3.2"/><path d="M11 12.2v3.6M9.2 14h3.6" opacity=".7"/>`,
    relic: `<path d="M12 2l6 5.2L12 22 6 7.2z"/><path d="M6 7.2h12M12 2v6.5" opacity=".7"/><path d="M12 8.5l2.2 2.4-2.2 6.6-2.2-6.6z" fill="currentColor" stroke="none"/>`,
    rift: `<ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(-35 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(35 12 12)" opacity=".6"/><circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"/>`,
    capsule: `<rect x="6" y="6.5" width="12" height="11.5" rx="3"/><path d="M9 3h6M12 3v3.5M12 18v3M9 21h6"/><circle cx="12" cy="12.2" r="2.1" fill="currentColor" stroke="none"/>`,
    awaken: `<circle cx="12" cy="12" r="9.5" stroke-dasharray="2.6 3.2"/><path d="M12 4.2l2.2 4.9 5.3.6-3.9 3.6 1.1 5.3L12 16l-4.7 2.6 1.1-5.3-3.9-3.6 5.3-.6z" fill="currentColor" stroke="none"/>`,
    hidden_item: `<rect x="5" y="10" width="14" height="10.5" rx="2.4"/><path d="M8.2 10V7.6a3.8 3.8 0 0 1 7.6 0V10"/><circle cx="12" cy="15.2" r="1.5" fill="currentColor" stroke="none"/>`
  };

  /* ---------------- Weapons ---------------- */
  const WEAPONS = [
    {
      id: 'plasma', name: '플라즈마 라이플', tag: '연사', color: '#5fd8ff',
      desc: '가장 가까운 적에게 고속 플라즈마 탄을 연사합니다.',
      detail: l => `피해 ${Math.round(10 + 2.6 * (l - 1))} · 연사 ${(0.46 - 0.035 * (l - 1)).toFixed(2)}s` + (l >= 4 ? ' · 2연장' : '') + (l >= 5 ? ' · 관통' : '')
    },
    {
      id: 'shotgun', name: '산탄 블래스터', tag: '근접 폭발', color: '#ffd166',
      desc: '전방 부채꼴로 산탄을 퍼붓는 근접 고화력 무기.',
      detail: l => `산탄 ${5 + (l - 1)}발 · 피해 ${Math.round(8 + 2.5 * (l - 1))}`
    },
    {
      id: 'blade', name: '에너지 블레이드', tag: '공전', color: '#8ff0ff',
      desc: '주위를 도는 회전 칼날이 적을 베고 밀쳐냅니다.',
      detail: l => `칼날 ${1 + Math.floor((l - 1) / 2)}기 · 피해 ${Math.round(8 + 3.4 * (l - 1))}`
    },
    {
      id: 'boomerang', name: '부메랑 디스크', tag: '관통 왕복', color: '#c58cff',
      desc: '관통한 뒤 되돌아오는 바이올렛 디스크.',
      detail: l => `디스크 ${1 + (l >= 3 ? 1 : 0) + (l >= 5 ? 1 : 0)}기 · 피해 ${Math.round(13 + 4 * (l - 1))}`
    },
    {
      id: 'napalm', name: '네이팜 플라즈마', tag: '장판', color: '#ff9a3d',
      desc: '투척 후 불타는 플라즈마 장판을 남깁니다.',
      detail: l => `장판 ${1 + (l >= 3 ? 1 : 0) + (l >= 5 ? 1 : 0)}개 · 피해 ${Math.round(13 + 3.5 * (l - 1))} + 도트`
    },
    {
      id: 'tesla', name: '체인 테슬라', tag: '연쇄 번개', color: '#7fe4ff',
      desc: '가까운 적에게 연쇄 번개 아크를 방출합니다.',
      detail: l => `연쇄 ${3 + l}회 · 피해 ${Math.round(12 + 4 * (l - 1))}`
    },
    {
      id: 'drone', name: '오비탈 드론', tag: '유도탄', color: '#6fffe0',
      desc: '주위를 선회하며 유도탄을 쏘는 오비탈 드론.',
      detail: l => `드론 ${1 + (l >= 3 ? 1 : 0) + (l >= 5 ? 1 : 0)}기 · 피해 ${Math.round(8 + 2.6 * (l - 1))}`
    },
    {
      id: 'hammer', name: '그래비티 해머', tag: '광역 낙하', color: '#ffb347',
      desc: '적 위치에 낙하해 광역 충격파를 일으킵니다.',
      detail: l => `해머 ${1 + (l >= 3 ? 1 : 0) + (l >= 5 ? 1 : 0)}기 · 피해 ${Math.round(24 + 8 * (l - 1))}`
    },
    {
      id: 'railgun', name: '레일건 레이저', tag: '관통 빔', color: '#ffd166',
      desc: '일직선의 모든 적을 관통하는 고출력 빔.',
      detail: l => `피해 ${Math.round(32 + 11 * (l - 1))} · 폭 ${(12 + 2.4 * l).toFixed(0)}`
    },
    {
      id: 'missile', name: '마이크로 미사일', tag: '폭발', color: '#ff7a8a',
      desc: '밀집 지역에 유도 미사일을 발사해 폭발시킵니다.',
      detail: l => `미사일 ${1 + Math.floor((l - 1) / 2)}발 · 폭발 피해 ${Math.round(20 + 7 * (l - 1))}`
    },
    {
      id: 'cryo', name: '크라이오 펄스', tag: '감속', color: '#a8ecff',
      desc: '주변에 냉기 파동을 퍼뜨려 피해를 주고 감속시킵니다.',
      detail: l => `피해 ${Math.round(14 + 5 * (l - 1))} · 감속 · 반경 ${(120 + 12 * l)}` + (l >= 3 ? ' · 2중 파동' : '')
    },
    {
      id: 'blackhole', name: '블랙홀 오브', tag: '흡인', color: '#b07bff',
      desc: '적을 끌어당기는 중력 구체를 생성합니다.',
      detail: l => `반경 ${(70 + 6 * l)} · 지속 ${(2.2 + 0.2 * l).toFixed(1)}s · 피해 ${Math.round(7 + 2.5 * (l - 1))}`
    }
  ];

  /* ---------------- Passives ---------------- */
  const PASSIVES = [
    { id: 'powder', name: '고폭 코어', short: '공격력', desc: '모든 공격 피해 +8%', per: 'Lv' },
    { id: 'mag', name: '오버클럭 탄창', short: '공속', desc: '공격 속도 +7%', per: 'Lv' },
    { id: 'booster', name: '부스터 슈즈', short: '이동', desc: '이동 속도 +7%', per: 'Lv' },
    { id: 'coil', name: '자석 필드', short: '획득', desc: '획득 범위 +22%', per: 'Lv' },
    { id: 'warhead', name: '확장 탄두', short: '범위', desc: '공격 범위 +10%', per: 'Lv' },
    { id: 'armor', name: '티타늄 장갑', short: '방어', desc: '받는 피해 -5%', per: 'Lv' },
    { id: 'medkit', name: '나노 리페어', short: '회복', desc: '최대 체력 +15 · 초당 재생 +0.35', per: 'Lv' },
    { id: 'coolant', name: '냉각 모듈', short: '쿨타임', desc: '쿨타임 -6%', per: 'Lv' },
    { id: 'dice', name: '퀀텀 주사위', short: '치명타', desc: '치명타 확률 +5%', per: 'Lv' },
    { id: 'battery', name: '에너지 배터리', short: '지속', desc: '효과 지속시간 +12%', per: 'Lv' },
    { id: 'cryo_core', name: '크라이오 코어', short: '냉기', desc: '빙결·감속 지속 +15% · 냉기 피해 +10%', per: 'Lv' },
    { id: 'grav', name: '중력 증폭기', short: '중력', desc: '흡인력·중력 범위 +12%', per: 'Lv' }
  ];

  /* ---------------- Evolutions (12, 1:1) ---------------- */
  const EVOS = [
    { id: 'hyper', name: '하이퍼 벌컨', base: 'plasma', need: 'mag', color: '#ffd166', desc: '무한 연사 골든 탄막으로 전방을 갈아버립니다.' },
    { id: 'dragon', name: '드래곤 브레스', base: 'shotgun', need: 'powder', color: '#ff9a3d', desc: '관통하는 화염 산탄이 적을 불태웁니다.' },
    { id: 'blade_storm', name: '블레이드 스톰', base: 'blade', need: 'warhead', color: '#8ff0ff', desc: '거대 고속 회전 칼날 4기가 폭풍을 일으킵니다.' },
    { id: 'cyclone', name: '사이클론 디스크', base: 'boomerang', need: 'coil', color: '#c58cff', desc: '화면을 횡단하는 회전 절단기가 모든 것을 베어냅니다.' },
    { id: 'inferno', name: '인페르노 필드', base: 'napalm', need: 'coolant', color: '#4ab4ff', desc: '겹겹이 타오르는 블루 고열 장판.' },
    { id: 'storm_coil', name: '스톰 코일', base: 'tesla', need: 'battery', color: '#9fdcff', desc: '광역 낙뢰와 마비 연쇄로 적을 멈춥니다.' },
    { id: 'omega', name: '오메가 편대', base: 'drone', need: 'dice', color: '#6fffe0', desc: '쌍발 크리티컬 유도 미사일 편대.' },
    { id: 'titan', name: '타이탄 크러셔', base: 'hammer', need: 'armor', color: '#ffb347', desc: '초대형 지진 충격파로 대지를 뒤흔듭니다.' },
    { id: 'orbital', name: '오비탈 빔 캐논', base: 'railgun', need: 'medkit', color: '#ffe27a', desc: '360° 관통 고출력 광선을 방출합니다.' },
    { id: 'nuke', name: '핵폭격 런처', base: 'missile', need: 'booster', color: '#ff7a8a', desc: '초대형 핵폭발과 충격파로 화면을 삼킵니다.' },
    { id: 'zero', name: '앱솔루트 제로', base: 'cryo', need: 'cryo_core', color: '#a8ecff', desc: '광역 빙결·파쇄 펄스로 모든 것을 얼려 부숩니다.' },
    { id: 'singularity', name: '싱귤래리티', base: 'blackhole', need: 'grav', color: '#c08bff', desc: '거대 블랙홀이 적을 흡인하고 붕괴 폭발합니다.' }
  ];

  /* ---------------- Hulls (characters) ---------------- */
  const HULLS = [
    { id: 'vanguard', name: '뱅가드', en: 'VANGUARD', tier: 1, desc: '균형형 전술 코어', perk: '균형 잡힌 성능', start: 'plasma', cost: 0, colA: '#ffffff', colB: '#2d9bd6', accent: '#5fd8ff', bonus: {}, icon: 'h_vanguard' },
    { id: 'stormwing', name: '스톰윙', en: 'STORMWING', tier: 2, desc: '번개 특화 제트 윙', perk: '공속 +15% · 이동 +5%', start: 'tesla', cost: 4, colA: '#e6f0ff', colB: '#3d7bff', accent: '#7fe4ff', bonus: { rate: 0.15, spd: 0.05 }, icon: 'h_stormwing' },
    { id: 'glacier', name: '글레이셔', en: 'GLACIER', tier: 2, desc: '빙결·감속 특화 크라이오 요격기', perk: '빙결 시작 · 쿨타임 -12% · 공격 +8% · 체력 +10%', start: 'cryo', cost: 8, cond: { type: 'kills', need: 500 }, colA: '#eafcff', colB: '#2e9fcc', accent: '#a8ecff', bonus: { cd: 0.12, dmg: 0.08, hp: 0.10 }, icon: 'h_glacier' },
    { id: 'valkyrie', name: '발키리', en: 'VALKYRIE', tier: 2, desc: '화염·폭발 중장갑', perk: '체력 +35% · 공격 +18% · 피해감소 12%', start: 'shotgun', cost: 15, colA: '#ffe6c9', colB: '#e06a1f', accent: '#ffb347', bonus: { hp: 0.35, dmg: 0.18, dr: 0.12 }, icon: 'h_valkyrie' },
    { id: 'tempest', name: '템페스트', en: 'TEMPEST', tier: 3, desc: '레일건 관통·치명 특화 저격 기체', perk: '레일건 시작 · 치명타 +12%p · 치명타 피해 +40% · 공격 +10%', start: 'railgun', cost: 28, cond: { type: 'clear', need: 15 }, colA: '#fff3c9', colB: '#c98a1c', accent: '#ffd166', bonus: { crit: 0.12, critDmg: 0.40, dmg: 0.10 }, icon: 'h_tempest' },
    { id: 'inferno', name: '인페르노', en: 'INFERNO', tier: 3, desc: '폭발·화염 특화 중화력 기체', perk: '미사일 시작 · 공격 범위 +25% · 공격 +14% · 체력 +15%', start: 'missile', cost: 42, cond: { type: 'boss', need: 5 }, colA: '#ffe0c2', colB: '#c2410c', accent: '#ff7a3d', bonus: { range: 0.25, dmg: 0.14, hp: 0.15 }, icon: 'h_inferno' },
    { id: 'phantom', name: '팬텀', en: 'PHANTOM', tier: 3, desc: '바이올렛 쌍날 기체', perk: '치명타 +20% · 공격 +14% · 이동 +12% · 쿨 -8% · 체력 +25% · 피해감소 12%', start: 'boomerang', cost: 60, colA: '#f0e6ff', colB: '#6b3dd6', accent: '#b07bff', bonus: { crit: 0.20, dmg: 0.14, spd: 0.12, cd: 0.08, hp: 0.25, dr: 0.12 }, icon: 'h_phantom' },
    { id: 'eclipse', name: '이클립스', en: 'ECLIPSE', tier: 4, desc: '드론·자석 특화 오비탈 기체', perk: '오비탈 드론 시작 · 획득 범위 +60% · 쿨타임 -10% · 치명타 +10%p', start: 'drone', cost: 90, cond: { type: 'clear', need: 40 }, colA: '#efe8ff', colB: '#5b3bd0', accent: '#b388ff', bonus: { pickup: 0.6, cd: 0.10, crit: 0.10 }, icon: 'h_eclipse' },
    { id: 'overlord', name: '오버로드', en: 'OVERLORD', tier: 4, desc: '광폭 연사·피버 가속 기체', perk: '공속 +20% · 피버 충전 +50% · 공격 +12% · 체력 +20%', start: 'plasma', cost: 125, cond: { type: 'fever', need: 10 }, colA: '#ffe3e8', colB: '#8a1f3d', accent: '#ff4d7d', bonus: { rate: 0.20, feverP: 0.50, dmg: 0.12, hp: 0.20 }, icon: 'h_overlord' },
    { id: 'solaris', name: '솔라리스', en: 'SOLARIS', tier: 4, desc: '광역 빔·범위 특화 항성 기체', perk: '레일건 시작 · 공격 범위 +30% · 공격 +15% · 쿨타임 -8%', start: 'railgun', cost: 165, cond: { type: 'clear', need: 60 }, colA: '#fff7d6', colB: '#d98a00', accent: '#ffb347', bonus: { range: 0.30, dmg: 0.15, cd: 0.08 }, icon: 'h_solaris' },
    { id: 'seraphim', name: '세라핌', en: 'SERAPHIM', tier: 5, desc: '치명·회복·쿨감 올인원 미틱 기체', perk: '치명타 +15%p · 치명타 피해 +50% · 쿨타임 -12% · 재생 +1.5/s · 체력 +20%', start: 'plasma', cost: 220, cond: { type: 'clearLegend', need: 80 }, colA: '#ffffff', colB: '#8a6a2a', accent: '#ffe9a8', bonus: { crit: 0.15, critDmg: 0.5, cd: 0.12, regen: 1.5, hp: 0.20 }, icon: 'h_seraphim' },
    { id: 'omega', name: '오메가', en: 'OMEGA', tier: 5, desc: '압도적 화력 미틱 플래그십', perk: '하이퍼 벌컨 시작 · 공격 +25% · 공속 +15% · 치명타 +12%p · 궁극기 충전 +50%', start: 'hyper', cost: 300, cond: { type: 'clearOrBoss', need: 100, boss: 25 }, colA: '#ffffff', colB: '#6d28d9', accent: '#f472b6', bonus: { dmg: 0.25, rate: 0.15, crit: 0.12, hp: 0.20, ultGain: 0.5 }, icon: 'h_omega' },
    { id: 'admin', name: 'ADMIN // ZERO', en: 'ADMIN//ZERO', tier: 99, desc: '관리자 전용 기체', perk: '하이퍼 벌컨 시작 · 올스탯 대폭 상승 · 궁극기 가속', start: 'hyper', cost: 0, admin: true, colA: '#ffffff', colB: '#ff3b5c', accent: '#ffd166', bonus: { rate: 0.35, hp: 0.5, crit: 0.2, spd: 0.2 }, icon: 'h_phantom' }
  ];

  /* ---------------- Meta upgrades ---------------- */
  const META = [
    { id: 'atk', name: '공격력', desc: '모든 피해 +5%', max: 10, icon: 'powder', color: '#ff8a7a' },
    { id: 'hp', name: '최대 체력', desc: '최대 체력 +10', max: 10, icon: 'heart', color: '#ff6a7c' },
    { id: 'spd', name: '이동 속도', desc: '이동 속도 +3%', max: 8, icon: 'wing', color: '#7fe4ff' },
    { id: 'xp', name: '경험치 획득', desc: '경험치 +6%', max: 8, icon: 'star', color: '#3dff9a' },
    { id: 'magnet', name: '자석 범위', desc: '획득 범위 +10%', max: 8, icon: 'coil', color: '#5fd8ff' },
    { id: 'crit', name: '치명타', desc: '치명타 확률 +2%', max: 8, icon: 'target', color: '#ffd166' }
  ];
  const REROLL = { baseCost: 5, costs: [5, 12, 28, 60], max: 4 };
  const GOLD_COST_BASE = 60, GOLD_COST_RATIO = 1.72;
  function goldCost(lv) { return Math.round(GOLD_COST_BASE * Math.pow(GOLD_COST_RATIO, lv)); }

  /* ---------------- Sectors (10 × 10 stages) ---------------- */
  const SECTORS = [
    {
      id: 1, name: '도심 격자', en: 'CITY GRID', accent: '#5fd8ff', grid: [96, 160, 225], center: [38, 110, 170],
      boss: { name: '크림슨 드레드노트', tint: null, kind: 'A' },
      enemies: ['beetle', 'runner', 'crawler', 'drone', 'tank'], weights: {},
      event: 'surround', eventName: '포위 섬멸'
    },
    {
      id: 2, name: '사이버 공단', en: 'CYBER WORKS', accent: '#ffb347', grid: [170, 140, 90], center: [120, 90, 40],
      boss: { name: '트윈 캐리어', tint: '#7fb4e8', kind: 'B' },
      enemies: ['beetle', 'runner', 'crawler', 'drone', 'tank', 'shieldbot', 'bomber'], weights: { tank: 1.5, shieldbot: 1.7, bomber: 1.4 },
      event: 'column', eventName: '장갑 행렬'
    },
    {
      id: 3, name: '크라이오 랩', en: 'CRYO LAB', accent: '#8fe6ff', grid: [110, 180, 225], center: [40, 120, 170],
      boss: { name: '크라이오 프리깃', tint: '#5fb8ff', kind: 'D' },
      enemies: ['beetle', 'crawler', 'drone', 'tank', 'frostshard', 'spore', 'warper', 'shieldbot'], weights: { frostshard: 1.9, spore: 1.5, drone: 1.4, shieldbot: 1.3 },
      event: 'chill', eventName: '한파 경보'
    },
    {
      id: 4, name: '볼트 발전소', en: 'VOLT PLANT', accent: '#ffe066', grid: [180, 170, 85], center: [110, 100, 30],
      boss: { name: '볼트 배틀크루저', tint: '#6fa8ff', kind: 'C' },
      enemies: ['beetle', 'runner', 'crawler', 'drone', 'charger', 'sniper', 'shieldbot'], weights: { charger: 1.8, sniper: 1.3, runner: 1.6, shieldbot: 1.1 },
      event: 'rush', eventName: '돌격 경보'
    },
    {
      id: 5, name: '네온 벙커', en: 'NEON BUNKER', accent: '#ff5fd0', grid: [170, 90, 180], center: [100, 30, 100],
      boss: { name: '오버로드 요새함', tint: '#ff9a3d', kind: 'F' },
      enemies: ['beetle', 'runner', 'drone', 'tank', 'splitcube', 'healer', 'warper', 'bomber'], weights: { splitcube: 1.9, healer: 1.1, drone: 1.6, bomber: 1.2 },
      event: 'crossfire', eventName: '십자 포화'
    },
    {
      id: 6, name: '오비탈 정거장', en: 'ORBITAL DOCK', accent: '#9a8cff', grid: [120, 120, 205], center: [50, 50, 140],
      boss: { name: '팬텀 스텔스 크루저', tint: '#8a6cff', kind: 'G' },
      enemies: ['beetle', 'runner', 'crawler', 'drone', 'tank', 'shieldbot', 'bomber', 'warper', 'splitcube'], weights: { drone: 1.5, warper: 1.4, splitcube: 1.2 },
      event: 'pods', eventName: '강하 포드'
    },
    {
      id: 7, name: '바이오 돔', en: 'BIO DOME', accent: '#5dff9a', grid: [80, 165, 120], center: [25, 110, 70],
      boss: { name: '톡식 아크십', tint: '#5dff6a', kind: 'K' },
      enemies: ['beetle', 'crawler', 'spore', 'splitcube', 'healer', 'tank', 'bomber'], weights: { spore: 2.3, crawler: 1.8, healer: 1.2, splitcube: 1.3 },
      event: 'swarm', eventName: '스포어 떼'
    },
    {
      id: 8, name: '레드 존', en: 'RED ZONE', accent: '#ff6a4a', grid: [185, 95, 70], center: [130, 40, 25],
      boss: { name: '그라비톤 이지스', tint: '#c9a6ff', kind: 'I' },
      enemies: ['beetle', 'runner', 'crawler', 'charger', 'bomber', 'sniper', 'tank'], weights: { bomber: 1.9, charger: 1.9, runner: 1.4, sniper: 1.2 },
      event: 'surge', eventName: '광폭화 파동'
    },
    {
      id: 9, name: '섀도우 넥서스', en: 'SHADOW NEXUS', accent: '#7f8cff', grid: [90, 100, 165], center: [30, 35, 100],
      boss: { name: '솔라 발리스타', tint: '#ffd166', kind: 'J' },
      enemies: ['beetle', 'runner', 'warper', 'sniper', 'drone', 'shieldbot', 'charger', 'frostshard'], weights: { warper: 1.9, sniper: 1.6, runner: 1.3, frostshard: 1.3 },
      event: 'ambush', eventName: '정예 매복'
    },
    {
      id: 10, name: '코어 성채', en: 'CORE CITADEL', accent: '#ffd166', grid: [175, 165, 150], center: [110, 95, 55],
      boss: { name: '오메가 플래그십', tint: '#ff5fd0', kind: 'E' },
      enemies: ['beetle', 'runner', 'crawler', 'drone', 'tank', 'shieldbot', 'bomber', 'spore', 'splitcube', 'warper', 'healer', 'charger', 'frostshard', 'sniper'],
      weights: { beetle: 1.1, runner: 1.1, crawler: 1.1, drone: 1.1, tank: 1.1, shieldbot: 1.1, bomber: 1.1, spore: 1.1, splitcube: 1.1, warper: 1.1, healer: 1.1, charger: 1.1, frostshard: 1.1, sniper: 1.1 },
      event: 'mixed', eventName: '전면전'
    }
  ];

  /* ---------------- Enemy base types ---------------- */
  const ETYPES = {
    beetle: { hp: 16, spd: 58, dmg: 8, r: 15, xp: 1, gold: 0.03, col: '#ff5d6c', name: '코랄 비틀', spr: 'beetle', ai: 'chase', desc: '무리 지어 달려드는 기본 군단형.' },
    runner: { hp: 10, spd: 106, dmg: 6, r: 12, xp: 1, gold: 0.03, col: '#3fffc9', name: '민트 러너', spr: 'runner', ai: 'chase', desc: '지그재그로 빠르게 파고드는 슬림 러너.' },
    crawler: { hp: 15, spd: 84, dmg: 10, r: 13, xp: 1, gold: 0.035, col: '#ff9a3d', name: '스파이키 크롤러', spr: 'crawler', ai: 'chase', desc: '회전하며 고속 돌진하는 스파이크 러너.' },
    drone: { hp: 26, spd: 50, dmg: 8, r: 15, xp: 2, gold: 0.05, col: '#c17bff', name: '퍼플 드론', spr: 'drone', ai: 'ranged', desc: '원거리에서 플라즈마 단발을 쏜다.' },
    tank: { hp: 72, spd: 38, dmg: 14, r: 23, xp: 4, gold: 0.09, col: '#63c6ff', name: '스틸 워든', spr: 'tank', ai: 'chase', desc: '둔하지만 단단한 중장갑 워든.' },
    shieldbot: { hp: 46, spd: 44, dmg: 11, r: 20, xp: 3, gold: 0.07, col: '#5fe4ff', name: '시안 실드봇', spr: 'shieldbot', ai: 'shield', desc: '전면 보호막 보유. 보호막을 먼저 깨야 한다.' },
    bomber: { hp: 20, spd: 78, dmg: 8, r: 14, xp: 2, gold: 0.05, col: '#ff8a4a', name: '엠버 봄버', spr: 'bomber', ai: 'bomber', desc: '근접하면 붉은 경고 원을 띄우고 자폭한다.' },
    spore: { hp: 30, spd: 40, dmg: 9, r: 15, xp: 2, gold: 0.05, col: '#7dff7a', name: '톡식 스포어', spr: 'spore', ai: 'spore', desc: '사망 시 독성 장판을 남긴다.' },
    splitcube: { hp: 34, spd: 56, dmg: 10, r: 15, xp: 2, gold: 0.06, col: '#6ff0ff', name: '분열 큐브', spr: 'splitcube', ai: 'split', desc: '처치하면 작은 미니 큐브 2~3개로 분열한다.' },
    minicube: { hp: 10, spd: 98, dmg: 6, r: 9, xp: 1, gold: 0.02, col: '#6ff0ff', name: '미니 큐브', spr: 'splitcube', ai: 'chase', scale: 0.58, desc: '분열 큐브에서 떨어져 나온 소형 큐브.' },
    warper: { hp: 24, spd: 56, dmg: 10, r: 14, xp: 2, gold: 0.06, col: '#ff5fd0', name: '텔레포트 링', spr: 'warper', ai: 'warper', desc: '깜빡이며 플레이어 근처로 순간이동한다.' },
    healer: { hp: 36, spd: 54, dmg: 6, r: 14, xp: 3, gold: 0.08, col: '#7dffa8', name: '리페어 노드', spr: 'healer', ai: 'healer', desc: '주변 적을 회복시키는 지원 개체.' },
    charger: { hp: 44, spd: 46, dmg: 15, r: 19, xp: 3, gold: 0.08, col: '#ff5a4a', name: '차저 불도저', spr: 'charger', ai: 'charger', desc: '붉은 예고선 뒤 고속 돌진한다.' },
    frostshard: { hp: 22, spd: 48, dmg: 8, r: 13, xp: 2, gold: 0.05, col: '#a8ecff', name: '프로스트 샤드', spr: 'frostshard', ai: 'frost', desc: '맞으면 둔화되는 냉기 투사체를 발사한다.' },
    sniper: { hp: 26, spd: 50, dmg: 12, r: 14, xp: 3, gold: 0.07, col: '#ff5a6a', name: '스나이퍼 트라이앵글', spr: 'sniper', ai: 'sniper', desc: '긴 조준선 뒤 고속 저격을 한다.' },
    treasure: { hp: 60, spd: 104, dmg: 0, r: 14, xp: 0, gold: 0, col: '#ffd166', name: '골드 트레저 봇', spr: 'treasure', ai: 'treasure', desc: '도망치는 희귀 보너스 봇. 잡으면 골드와 보급 상자!' },
    golden: { hp: 90, spd: 122, dmg: 0, r: 15, xp: 0, gold: 0, col: '#ffd166', name: '황금 드론', spr: 'treasure', ai: 'golden', desc: '5초 카운트다운 링 안에 격파해야 하는 타임어택 보너스 드론.' }
  };

  /* ---------------- Sector variants (tier per sector 0..9) ---------------- */
  const VARIANTS = [
    { tag: '기본형', name: '기본 개체', color: '#5fd8ff', desc: 'S01~S10 도심 격자. 기본 패턴의 적.' },
    { tag: 'MK-II', name: 'MK-II', color: '#cfe3ff', desc: 'S11~S20. 이동속도 +12%, 원거리 2연발.', spd: 1.12, ranged2: true },
    { tag: '크라이오 변이', name: '크라이오 변이', color: '#8fe6ff', desc: 'S21~S30. 사망 시 냉기 장판, 냉기탄 발사.', frostOnDeath: true, chillShot: true },
    { tag: '볼트 변이', name: '볼트 변이', color: '#ffe066', desc: 'S31~S40. 사망 시 전기 방전을 일으킨다.', boltOnDeath: true },
    { tag: '오버로드 변이', name: '오버로드 변이', color: '#ff7ad9', desc: 'S41~S50. 사망 시 잔탄 4방향 방출. 체력 +8%.', orbsOnDeath: 4, hp: 1.08 },
    { tag: '오비탈 변이', name: '오비탈 변이', color: '#9a8cff', desc: 'S51~S60. 주기적으로 플라즈마탄을 발사.', shootPeriodic: 5.5 },
    { tag: '바이오 변이', name: '바이오 변이', color: '#5dff9a', desc: 'S61~S70. 체력 재생, 사망 시 독성 장판.', regen: 0.012, toxicOnDeath: true },
    { tag: '인페르노 변이', name: '인페르노 변이', color: '#ff7040', desc: 'S71~S80. 빈사 시 폭주, 사망 시 폭발.', enrageLow: true, blastOnDeath: true },
    { tag: '섀도우 변이', name: '섀도우 변이', color: '#7f8cff', desc: 'S81~S90. 주기적으로 순간이동.', blinkPeriodic: 4.2 },
    { tag: '코어 최상위', name: '코어 최상위 개체', color: '#ffd166', desc: 'S91~S100. 이중 오라 · 원거리 사격 + 사망 폭발 + 강화.', shootPeriodic: 4.5, blastOnDeath: true, spd: 1.1, hp: 1.15, coreAura: true }
  ];

  /* ---------------- Monster codex (display order) ---------------- */
  const MONSTERS = ['beetle', 'crawler', 'drone', 'runner', 'tank', 'shieldbot', 'bomber', 'spore', 'splitcube', 'warper', 'healer', 'charger', 'frostshard', 'sniper', 'treasure'];
  const SECTOR_UNLOCK = { 1: 'S01~', 2: 'S11~', 3: 'S21~', 4: 'S31~', 5: 'S41~', 6: 'S51~', 7: 'S61~', 8: 'S71~', 9: 'S81~', 10: 'S91~' };
  const MONSTER_SECTOR = { beetle: 1, runner: 1, crawler: 1, drone: 1, tank: 1, shieldbot: 2, bomber: 2, frostshard: 3, spore: 3, warper: 3, charger: 4, sniper: 4, splitcube: 5, healer: 5, treasure: 2 };

  const WEAPON_MAP = {}, PASSIVE_MAP = {}, EVO_MAP = {}, HULL_MAP = {}, SECTOR_MAP = {};
  WEAPONS.forEach(w => WEAPON_MAP[w.id] = w);
  PASSIVES.forEach(p => PASSIVE_MAP[p.id] = p);
  EVOS.forEach(e => EVO_MAP[e.id] = e);
  HULLS.forEach(h => HULL_MAP[h.id] = h);
  SECTORS.forEach(s => SECTOR_MAP[s.id] = s);

  /* ---------------- Equipment (4 slots x 3 series x 4 grades) ---------------- */
  const EQUIP_SLOTS = [
    { id: 'weapon', name: '무기', icon: 'plasma' },
    { id: 'glove', name: '장갑', icon: 'target' },
    { id: 'plate', name: '장갑판', icon: 'armor' },
    { id: 'booster', name: '부스터', icon: 'wing' }
  ];
  const EQUIP_GRADES = [
    { id: 'common', name: '일반', color: '#9fb0c4' },
    { id: 'rare', name: '희귀', color: '#4aa8ff' },
    { id: 'epic', name: '에픽', color: '#b06bff' },
    { id: 'legend', name: '전설', color: '#ffd166' }
  ];
  const EQUIP_SERIES = [
    { id: 'pulse_carbine', slot: 'weapon', name: '펄스 카빈', stat: 'atkP', vals: [2, 4, 7, 11], desc: '공격력 +%', fam: 'assault' },
    { id: 'crit_rifle', slot: 'weapon', name: '크리티컬 라이플', stat: 'crit', vals: [2, 4, 7, 11], desc: '치명타 확률 +%p', fam: 'precision' },
    { id: 'rapid_blaster', slot: 'weapon', name: '래피드 블래스터', stat: 'cd', vals: [2, 4, 7, 11], desc: '쿨타임 -%', fam: 'overdrive' },
    { id: 'power_gauntlet', slot: 'glove', name: '파워 건틀렛', stat: 'atkP', vals: [2, 4, 6, 10], desc: '공격력 +%', fam: 'assault' },
    { id: 'target_glove', slot: 'glove', name: '타겟팅 글러브', stat: 'crit', vals: [2, 4, 7, 11], desc: '치명타 확률 +%p', fam: 'precision' },
    { id: 'cooldown_grip', slot: 'glove', name: '쿨다운 그립', stat: 'cd', vals: [2, 3, 6, 9], desc: '쿨타임 -%', fam: 'overdrive' },
    { id: 'titanium_plate', slot: 'plate', name: '티타늄 플레이트', stat: 'hpP', vals: [5, 10, 18, 28], desc: '최대 체력 +%', fam: 'assault' },
    { id: 'reactive_armor', slot: 'plate', name: '리액티브 아머', stat: 'dr', vals: [3, 5, 8, 12], desc: '받는 피해 -%p', fam: 'overdrive' },
    { id: 'nano_suit', slot: 'plate', name: '나노 수트', stat: 'regen', vals: [0.5, 1.0, 1.6, 2.5], desc: '초당 체력 재생', fam: 'precision' },
    { id: 'turbo_boot', slot: 'booster', name: '터보 부츠', stat: 'spdP', vals: [2, 4, 6, 10], desc: '이동속도 +%', fam: 'assault' },
    { id: 'magnet_core', slot: 'booster', name: '마그넷 코어', stat: 'pick', vals: [6, 12, 20, 32], desc: '획득 범위 +%', fam: 'precision' },
    { id: 'expansion_pack', slot: 'booster', name: '익스팬션 팩', stat: 'range', vals: [2, 4, 7, 11], desc: '공격 범위 +%', fam: 'overdrive' },
    /* ---- v4.0 신규 12종 (슬롯당 3종 × 4슬롯) ---- */
    { id: 'reaper_cannon', slot: 'weapon', name: '리퍼 캐논', stat: 'critDmg', vals: [8, 15, 25, 38], desc: '치명타 피해 +%', fam: 'precision' },
    { id: 'piercer', slot: 'weapon', name: '관통 레일', stat: 'bossDmg', vals: [4, 8, 13, 20], desc: '보스 추가 피해 +%', fam: 'assault' },
    { id: 'fever_core', slot: 'weapon', name: '피버 코어', stat: 'feverP', vals: [6, 12, 20, 30], desc: '피버 게이지 충전 +%', fam: 'overdrive' },
    { id: 'executioner_grip', slot: 'glove', name: '집행자 그립', stat: 'critDmg', vals: [6, 12, 20, 30], desc: '치명타 피해 +%', fam: 'precision' },
    { id: 'vamp_gauntlet', slot: 'glove', name: '뱀파이어 건틀렛', stat: 'lifesteal', vals: [1, 2, 3, 5], desc: '처치당 체력 +', fam: 'assault' },
    { id: 'hunter_glove', slot: 'glove', name: '헌터 글러브', stat: 'bossDmg', vals: [5, 9, 15, 23], desc: '보스 추가 피해 +%', fam: 'precision' },
    { id: 'leech_plate', slot: 'plate', name: '리치 플레이트', stat: 'lifesteal', vals: [1, 2, 4, 6], desc: '처치당 체력 +', fam: 'assault' },
    { id: 'scholar_plate', slot: 'plate', name: '학자 플레이트', stat: 'xpP', vals: [5, 10, 16, 25], desc: '경험치 획득 +%', fam: 'precision' },
    { id: 'gilded_plate', slot: 'plate', name: '황금 플레이트', stat: 'goldP', vals: [5, 10, 16, 25], desc: '골드 획득 +%', fam: 'overdrive' },
    { id: 'treasure_drive', slot: 'booster', name: '트레저 드라이브', stat: 'goldP', vals: [4, 8, 14, 22], desc: '골드 획득 +%', fam: 'assault' },
    { id: 'insight_drive', slot: 'booster', name: '인사이트 드라이브', stat: 'xpP', vals: [4, 8, 14, 22], desc: '경험치 획득 +%', fam: 'precision' },
    { id: 'overdrive_core', slot: 'booster', name: '오버드라이브 코어', stat: 'feverP', vals: [5, 10, 17, 26], desc: '피버 게이지 충전 +%', fam: 'overdrive' }
  ];
  const PULL = {
    gold: { cur: 'gold', cost: 180, rates: [84, 14, 2, 0], pity: 10, pityGrade: 2, label: '골드 상자' },
    core: { cur: 'cores', cost: 10, rates: [0, 62, 32, 6], pity: 12, pityGrade: 3, label: '코어 상자' }
  };

  /* ---------------- Daily supply (7-day streak) ---------------- */
  const DAILY = [
    { d: 1, gold: 30, cores: 0 }, { d: 2, gold: 45, cores: 0 }, { d: 3, gold: 60, cores: 0 },
    { d: 4, gold: 80, cores: 0 }, { d: 5, gold: 100, cores: 0 }, { d: 6, gold: 120, cores: 0 },
    { d: 7, gold: 150, cores: 2 }
  ];

  /* ---------------- Achievements (39, 4 tiers; titles are cosmetic only) ---------------- */
  const ACH = [
    { id: 'first_sortie', tier: 'common', cores: 1, title: '신출내기', name: '첫 출격', desc: '스테이지 1회 출격' },
    { id: 'login_1', tier: 'common', cores: 1, title: '출근 도장', name: '일일 보급', desc: '일일 보급 1회 수령' },
    { id: 'first_boss', tier: 'common', cores: 2, title: '보스 헌터', name: '첫 보스 처치', desc: '보스 1회 처치' },
    { id: 'first_evo', tier: 'common', cores: 2, title: '조합의 시작', name: '첫 조합', desc: '특수무기 1종 해금' },
    { id: 'kills_1000', tier: 'common', cores: 1, title: '학살자', name: '1,000킬', desc: '누적 1,000킬', goal: 1000 },
    { id: 'first_equip', tier: 'common', cores: 1, title: '장비병', name: '장비 첫 장착', desc: '장비 1개 장착' },
    { id: 'clear_5', tier: 'common', cores: 1, title: '첫 관문', name: 'S5 클리어', desc: 'S5 중간보스 격파' },
    { id: 'clear_10', tier: 'common', cores: 2, title: '관문 돌파', name: 'S10 클리어', desc: 'S10 최종보스 격파' },
    { id: 'treasure_1', tier: 'common', cores: 1, title: '보물 사냥꾼', name: '트레저 헌터', desc: '골드 트레저 봇 1회 격파', goal: 1 },
    { id: 'gold_1000', tier: 'common', cores: 1, title: '알뜰 살림', name: '부자', desc: '누적 골드 1,000 획득', goal: 1000 },
    { id: 'boss_5', tier: 'common', cores: 1, title: '보스 사냥꾼', name: '보스 5회', desc: '보스 5회 처치', goal: 5 },
    { id: 'kills_10000', tier: 'rare', cores: 3, title: '전장의 지배자', name: '10,000킬', desc: '누적 10,000킬', goal: 10000 },
    { id: 'clear_25', tier: 'rare', cores: 3, title: '중부 돌파', name: 'S25 클리어', desc: 'S25 클리어' },
    { id: 'evos_6', tier: 'rare', cores: 4, title: '조합 마스터', name: '특수무기 6종', desc: '특수무기 6종 해금', goal: 6 },
    { id: 'epic_craft', tier: 'rare', cores: 3, title: '장인', name: '에픽 합성', desc: '에픽 장비 1회 합성' },
    { id: 'evo2_run', tier: 'rare', cores: 3, title: '투 무기', name: '한 판 2조합', desc: '한 판에 특수무기 2개 완성', goal: 2 },
    { id: 'login_7', tier: 'rare', cores: 5, title: '7일 개근', name: '연속 7일 출석', desc: '연속 7일 출석', goal: 7 },
    { id: 'runs_10', tier: 'rare', cores: 3, title: '단골 용병', name: '10회 출격', desc: '총 10회 출격', goal: 10 },
    { id: 'equip_rare', tier: 'rare', cores: 2, title: '중급 장비', name: '희귀 장비', desc: '희귀 등급 이상 장비 장착' },
    { id: 'clear_20', tier: 'rare', cores: 3, title: '2섹터 정복', name: 'S20 클리어', desc: 'S20 최종보스 격파' },
    { id: 'kills_50000', tier: 'hero', cores: 8, title: '재앙', name: '50,000킬', desc: '누적 50,000킬', goal: 50000 },
    { id: 'clear_50', tier: 'hero', cores: 8, title: '결전 돌파', name: 'S50 클리어', desc: 'S50 최종보스 격파' },
    { id: 'evos_12', tier: 'hero', cores: 10, title: '만물 조합', name: '특수무기 12종', desc: '특수무기 12종 전체 해금', goal: 12 },
    { id: 'legend_craft', tier: 'hero', cores: 8, title: '전설의 장인', name: '전설 합성', desc: '전설 장비 1회 합성' },
    { id: 'no_revive_s30', tier: 'hero', cores: 8, title: '무결점 전술', name: '노부활 S30', desc: '부활 없이 S30 클리어' },
    { id: 'evo4_run', tier: 'hero', cores: 10, title: '쿼드 조합', name: '한 판 4조합', desc: '한 판에 특수무기 4개 완성', goal: 4 },
    { id: 'hulls_all', tier: 'hero', cores: 8, title: '기체 수집가', name: '전 기체 해금', desc: '전술 기체 12종 모두 해금', goal: 12 },
    { id: 'clear_75', tier: 'hero', cores: 10, title: '최전선', name: 'S75 클리어', desc: 'S75 최종보스 격파' },
    { id: 'equip_epic', tier: 'hero', cores: 5, title: '에픽 헌터', name: '에픽 장비', desc: '에픽 등급 이상 장비 장착' },
    { id: 'clear_100', tier: 'hell', cores: 15, title: '코어 정복자', name: 'S100 클리어', desc: 'S100 최종보스 격파' },
    { id: 'no_revive_s100', tier: 'hell', cores: 20, title: '완벽한 정복', name: '노부활 S100', desc: '부활 없이 S100 클리어' },
    { id: 'evo6_run', tier: 'hell', cores: 15, title: '풀 슬롯 전설', name: '한 판 6조합', desc: '한 판에 특수무기 6개 완성', goal: 6 },
    { id: 'boss_nohit', tier: 'hell', cores: 15, title: '유령', name: '보스 노피격', desc: 'S10 이상 섹터 보스전을 노피격으로 격파' },
    { id: 'legend_full', tier: 'hell', cores: 20, title: '전설 세트', name: '전설 4부위', desc: '전설 장비 4부위 풀세트 장착' },
    { id: 'treasure_20', tier: 'hell', cores: 10, title: '보물 대왕', name: '트레저 20격파', desc: '골드 트레저 봇 20회 격파', goal: 20 },
    { id: 'endless_150', tier: 'hell', cores: 15, title: '끝없는 투쟁', name: 'S150 돌파', desc: '무한 모드 S150 도달', goal: 150 },
    { id: 'stage200', tier: 'hell', cores: 20, title: '미지의 목격자', name: 'STAGE 200', desc: 'STAGE 200 미지의 개체 목격', secret: true },
    { id: 'boss_50', tier: 'hell', cores: 12, title: '보스 도살자', name: '보스 50회', desc: '보스 50회 처치', goal: 50 },
    { id: 'all_clear', tier: 'hell', cores: 25, title: '패왕', name: '전 스테이지 클리어', desc: 'S1~S100 전 스테이지 클리어', goal: 100 },
    { id: 'sys_transcend', tier: 'mythic', cores: 30, title: '시스템 초월자', mythicTitle: true, name: '시스템 초월자', desc: 'STAGE 200 미지의 개체 격파 — 디바이드 제로로 불사 장벽을 찢었다', secret: true, opt: '공격력 +25% · 공격속도 +15% · 치명타 +10% · 골드 획득 +25%' }
  ];
  const EQUIP_SERIES_MAP = {}, EQUIP_SLOT_MAP = {}, EQUIP_GRADE_MAP = {}, EQUIP_GRADE_IDX = { common: 0, rare: 1, epic: 2, legend: 3 };
  EQUIP_SERIES.forEach(e => EQUIP_SERIES_MAP[e.id] = e);
  EQUIP_SLOTS.forEach(e => EQUIP_SLOT_MAP[e.id] = e);
  EQUIP_GRADES.forEach(e => EQUIP_GRADE_MAP[e.id] = e);

  /* ================= v2: additional content (7 systems) ================= */
  /* ① random hidden bosses (separate from S200 NULL // SINGULARITY) */
  const RHIDDEN = [
    {
      id: 'abyss', name: '어비스 팬텀', en: 'ABYSS PHANTOM', kind: 'X', color: '#8a5cff', tint: '#7a5cff',
      hint: '심연 잠식 — 소용돌이 탄막 · 순간이동 기습',
      desc: '차원 틈에서 난입하는 심연의 사냥꾼. 회전하는 보라 탄막을 흘린다.',
      acts: [{ id: 'spiral', cd: 4.2, t: 2.4, n: 14 }, { id: 'blink', cd: 5.0, t: 4.0 }, { id: 'radial', cd: 5.4, t: 6.0, n: 12 }],
      trace: 'abyss_trace'
    },
    {
      id: 'chrono', name: '크로노 아비터', en: 'CHRONO ARBITER', kind: 'Y', color: '#5fd8ff', tint: '#5fd8ff',
      hint: '시간 심판 — 십자 레이저 · 고속 돌진 · 저격 빔',
      desc: '시간의 균형을 수호하는 기계 심판. 시안빛 레이저로 공간을 가른다.',
      acts: [{ id: 'cross', cd: 6.2, t: 2.6 }, { id: 'dash', cd: 4.8, t: 3.4, n: 2 }, { id: 'sniper', cd: 4.2, t: 3.0 }],
      trace: 'chrono_trace'
    }
  ];
  const RHIDDEN_MAP = {}; RHIDDEN.forEach(r => RHIDDEN_MAP[r.id] = r);
  const RHIDDEN_RATE = 0.055; // 5.5% per run, at most once, after mid-stage

  /* ② companion combat drones (separate from orbital drone weapon) */
  const DRONE_TYPES = [
    { id: 'attack', name: '스팅어', role: '공격형', icon: 'drone_attack', color: '#ff7a8a', desc: '주기적으로 유도 펄스를 사격해 지원 화력을 더한다.' },
    { id: 'defense', name: '이지스', role: '방어형', icon: 'drone_defense', color: '#5fd8ff', desc: '주기적으로 탄막 차단 펄스를 방출하고 1회 피해를 막는 실드를 건다.' },
    { id: 'heal', name: '메디', role: '회복형', icon: 'drone_heal', color: '#5dff9a', desc: '주기적으로 나노 펄스를 방출해 체력을 소량 회복한다.' },
    { id: 'collect', name: '스카우트', role: '자원 수집형', icon: 'drone_collect', color: '#ffd166', desc: '획득 범위를 넓히고 주기적으로 보너스 골드를 수집한다.' }
  ];
  const DRONE_GRADES = [
    { id: 'common', name: '일반', color: '#9fb0c4', mul: 1.00 },
    { id: 'rare', name: '희귀', color: '#4aa8ff', mul: 1.35 },
    { id: 'epic', name: '에픽', color: '#b06bff', mul: 1.80 },
    { id: 'legend', name: '전설', color: '#ffd166', mul: 2.40 }
  ];
  const DRONE_TUNE = {
    attack: { interval: [1.5, 1.3, 1.15, 1.0], dmg: 8, dmgLv: 1.9 },
    defense: { interval: [9, 8, 7, 6], radius: [84, 104, 124, 146], barrier: 1 },
    heal: { interval: [7, 6.5, 6, 5.5], pct: 0.03, flat: 0.6 },
    collect: { interval: 5, pickup: [0.15, 0.22, 0.30, 0.40], gold: [1, 2, 3, 4] }
  };
  const DRONE_LEVEL_MAX = 10;
  const DRONE_UP_COST = 30; // gold = 30 * lv * (gradeIdx+1)
  function droneUpCost(lv, gi) { return Math.round(DRONE_UP_COST * Math.max(1, lv) * ((gi || 0) + 1)); }
  const DRONE_TYPE_MAP = {}, DRONE_GRADE_MAP = {}, DRONE_GRADE_IDX = { common: 0, rare: 1, epic: 2, legend: 3 };
  DRONE_TYPES.forEach(t => DRONE_TYPE_MAP[t.id] = t);
  DRONE_GRADES.forEach(g => DRONE_GRADE_MAP[g.id] = g);
  /* drone drop grade weights per source: [common, rare, epic, legend] */
  const DRONE_DROP = {
    rhboss: { chance: 0.75, w: [0, 45, 40, 15] },
    capsule: { chance: 1.0, w: [50, 35, 13, 2] },
    rift: { chance: 0.70, w: [0, 45, 40, 15] },
    box: { chance: 0.06, w: [70, 25, 5, 0] }
  };

  /* ③ forbidden relics — double-edged choices */
  const RELICS = [
    { id: 'blood_overcharge', name: '피의 과충전', icon: 'powder', color: '#ff5d6c', buff: '공격력 +35%', risk: '최대 HP -20%', desc: '코어를 핏빛으로 과가동한다.', mods: { dmg: 0.35, maxHp: -0.20 } },
    { id: 'glass_cannon', name: '유리 대포', icon: 'target', color: '#ff9a3d', buff: '치명타 피해 +80%', risk: '받는 피해 +30%', desc: '한 발에 모든 것을 거는 초임계 탄두.', mods: { critDmg: 0.80, taken: 0.30 } },
    { id: 'grav_shackle', name: '중력 족쇄', icon: 'grav', color: '#b06bff', buff: '범위 +45% · 공격 +25%', risk: '이동 속도 -18%', desc: '무거워진 몸으로 공간을 짓누른다.', mods: { range: 0.45, dmg: 0.25, speed: -0.18 } },
    { id: 'greed_pact', name: '탐욕의 계약', icon: 'coin', color: '#ffd166', buff: '골드 · 경험치 +60%', risk: '적 이동 속도 +20%', desc: '보상이 커진 만큼 사냥감도 빨라진다.', mods: { gold: 0.60, xp: 0.60, enemySpd: 0.20 } },
    { id: 'void_pulse', name: '공허의 맥동', icon: 'blackhole', color: '#8a7bff', buff: '쿨타임 -25%', risk: '회복 효율 -50%', desc: '공허가 스킬을 재촉하고 생명을 삼킨다.', mods: { cd: -0.25, heal: -0.50 } },
    { id: 'time_rift', name: '시간의 균열', icon: 'clock', color: '#5fd8ff', buff: '궁극기 게이지 획득 +60%', risk: '보스 체력 +25%', desc: '시간을 비틀어 궁극기를 앞당긴다.', mods: { ult: 0.60, bossHp: 0.25 } },
    { id: 'hollow_core', name: '공허 핵', icon: 'cryo_core', color: '#c08bff', buff: '치명타 확률 +25%p', risk: '치명타 피해 -35%', desc: '빈 코어가 약점만 파고든다.', mods: { crit: 0.25, critDmg: -0.35 } },
    { id: 'shattered_armor', name: '파쇄 장갑', icon: 'armor', color: '#9fb6cf', buff: '받는 피해 감소 +22%p', risk: '공격력 -25%', desc: '장갑을 부숴 입고 화력을 내려놨다.', mods: { dr: 0.22, dmg: -0.25 } },
    { id: 'overclock_heart', name: '과열 심장', icon: 'battery', color: '#ff6a4a', buff: '이동 +22% · 공속 +20%', risk: '받는 피해 +20%', desc: '심장이 한계까지 뛰어 전신을 몰아붙인다.', mods: { speed: 0.22, rate: 0.20, taken: 0.20 } },
    { id: 'echo_shell', name: '반향 껍질', icon: 'heart', color: '#5dff9a', buff: '최대 HP +30% · 방어 +8%p', risk: '쿨타임 +18% · 이동 -8%', desc: '두꺼워진 껍질이 움직임을 늦춘다.', mods: { maxHp: 0.30, dr: 0.08, cd: 0.18, speed: -0.08 } }
  ];
  const RELIC_MAP = {}; RELICS.forEach(r => RELIC_MAP[r.id] = r);
  const RELIC_FIELDS = ['dmg', 'maxHp', 'crit', 'critDmg', 'taken', 'range', 'speed', 'cd', 'pickup', 'xp', 'gold', 'heal', 'ult', 'bossHp', 'enemySpd', 'dr', 'rate'];

  /* ④ secret supply capsules */
  const CAPSULE_RARITIES = [
    { id: 'common', name: '일반 캡슐', color: '#5fd8ff', hpMul: 1.0, time: 15, gold: 12, goldPerStage: 0.5, cores: 0, equipChance: 0.20, equipW: [40, 50, 10, 0], droneChance: 0.18, droneMin: 0, relicChance: 0.06 },
    { id: 'rare', name: '희귀 캡슐', color: '#4aa8ff', hpMul: 1.4, time: 14, gold: 22, goldPerStage: 0.7, cores: 1, equipChance: 0.55, equipW: [0, 65, 30, 5], droneChance: 0.35, droneMin: 0, relicChance: 0.14 },
    { id: 'epic', name: '에픽 캡슐', color: '#b06bff', hpMul: 1.9, time: 13, gold: 34, goldPerStage: 0.9, cores: 2, equipChance: 0.85, equipW: [0, 35, 50, 15], droneChance: 0.55, droneMin: 1, relicChance: 0.28 },
    { id: 'legend', name: '전설 캡슐', color: '#ffd166', hpMul: 2.5, time: 12, gold: 50, goldPerStage: 1.2, cores: 4, equipChance: 1.0, equipW: [0, 10, 55, 35], droneChance: 0.85, droneMin: 2, relicChance: 0.45 }
  ];
  const CAPSULE_MAP = {}, CAPSULE_IDX = {}; CAPSULE_RARITIES.forEach((c, i) => { CAPSULE_MAP[c.id] = c; CAPSULE_IDX[c.id] = i; });
  const CAPSULE_WEIGHTS = [56, 27, 13, 4];
  const CAPSULE_EVERY = [30, 44]; // spawn timer range (s)
  const CAPSULE_CHANCE = 0.40;

  /* ⑤ hull mastery & awakening */
  const MASTERY_DEF = { exp: [0, 250, 700, 1400, 2600], maxLv: 5, awakenLv: 5 };
  const AWAKEN = {
    vanguard: { dmg: 0.12, hp: 0.12, spd: 0.06, crit: 0.05, ultMul: 1.25, ultPlus: 4, desc: '공격 +12% · 체력 +12% · 이동 +6% · 치명타 +5%p · 궁극기 강화' },
    stormwing: { dmg: 0.10, rate: 0.10, cd: 0.08, spd: 0.05, ultMul: 1.25, ultPlus: 0.35, desc: '공격 +10% · 공속 +10% · 쿨 -8% · 이동 +5% · 궁극기 강화' },
    valkyrie: { dmg: 0.10, hp: 0.15, dr: 0.06, ultMul: 1.25, ultPlus: 6, desc: '공격 +10% · 체력 +15% · 피해감소 +6%p · 궁극기 강화' },
    phantom: { dmg: 0.10, crit: 0.12, spd: 0.08, cd: 0.06, ultMul: 1.25, ultPlus: 1.0, desc: '공격 +10% · 치명타 +12%p · 이동 +8% · 쿨 -6% · 궁극기 강화' }
  };
  const MASTERY_HULLS = ['vanguard', 'stormwing', 'valkyrie', 'phantom'];

  /* ⑥ dimensional rift */
  const RIFT = { every: [46, 62], chance: 0.24, life: 18, promptDist: 78, duration: 30, guards: 2, extraGuardAt: 15, rewardGold: 18, rewardGoldPerStage: 1.1, rewardCores: 3, droneChance: 0.65, equipChance: 1.0, equipW: [0, 30, 50, 20] };

  /* news / triggers for relic offers */
  const RELIC_TRIGGER = { timerEvery: [38, 54], timerChance: 0.16, elite: 0.06, mini: 0.10, mid: 0.20, sector: 0.35 };
  const RELIC_MAX_OFFER = 2;

  /* ⑦ unified codex — hidden items */
  const HIDDEN_ITEMS = [
    { id: 'genesis_shard', name: '제네시스 파편', icon: 'core', color: '#e8f6ff', desc: '정체불명의 파편. 싱귤래리티와 만나면 무언가 달라진다.' },
    { id: 'supply_capsule', name: '비밀 보급 캡슐', icon: 'capsule', color: '#5fd8ff', desc: '제한 시간 안에 파괴하면 숨겨진 보급을 꺼낼 수 있는 캡슐.' },
    { id: 'rift_shard', name: '차원 균열의 파편', icon: 'rift', color: '#b06bff', desc: '차원 균열을 뚫고 무손실로 귀환했을 때 남는 파편.' },
    { id: 'abyss_trace', name: '어비스의 흔적', icon: 'skull', color: '#8a5cff', desc: '어비스 팬텀을 격파하고 얻은 심연의 흔적.' },
    { id: 'chrono_trace', name: '크로노의 흔적', icon: 'clock', color: '#5fd8ff', desc: '크로노 아비터를 격파하고 얻은 시간의 흔적.' },
    { id: 'awaken_core', name: '각성의 인장', icon: 'awaken', color: '#ffd166', desc: '기체가 숙련의 끝에서 각성했음을 증명하는 인장.' }
  ];
  const HIDDEN_MAP = {}; HIDDEN_ITEMS.forEach(h => HIDDEN_MAP[h.id] = h);

  const EQUIP_STAT_TEXT = {
    atkP: v => '공격력 +' + v + '%', crit: v => '치명타 확률 +' + v + '%p', cd: v => '쿨타임 -' + v + '%',
    hpP: v => '최대 체력 +' + v + '%', dr: v => '받는 피해 -' + v + '%p', regen: v => '초당 체력 재생 +' + v,
    spdP: v => '이동속도 +' + v + '%', pick: v => '획득 범위 +' + v + '%', range: v => '공격 범위 +' + v + '%',
    critDmg: v => '치명타 피해 +' + v + '%', bossDmg: v => '보스 추가 피해 +' + v + '%',
    lifesteal: v => '처치당 체력 +' + v, goldP: v => '골드 획득 +' + v + '%', xpP: v => '경험치 획득 +' + v + '%', feverP: v => '피버 충전 +' + v + '%'
  };
  global.ZICON = ZICON;
  global.ZDATA = {
    WEAPONS, PASSIVES, EVOS, HULLS, META, REROLL, SECTORS, ETYPES, VARIANTS, MONSTERS, MONSTER_SECTOR, SECTOR_UNLOCK,
    WEAPON_MAP, PASSIVE_MAP, EVO_MAP, HULL_MAP, SECTOR_MAP,
    EQUIP_SLOTS, EQUIP_GRADES, EQUIP_SERIES, EQUIP_SERIES_MAP, EQUIP_SLOT_MAP, EQUIP_GRADE_MAP, EQUIP_GRADE_IDX, PULL,
    DAILY, ACH,
    goldCost,
    RHIDDEN, RHIDDEN_MAP, RHIDDEN_RATE, DRONE_TYPES, DRONE_GRADES, DRONE_TUNE, DRONE_LEVEL_MAX, DRONE_UP_COST, DRONE_TYPE_MAP, DRONE_GRADE_MAP, DRONE_GRADE_IDX, DRONE_DROP, droneUpCost,
    RELICS, RELIC_MAP, RELIC_FIELDS, RELIC_TRIGGER, RELIC_MAX_OFFER,
    CAPSULE_RARITIES, CAPSULE_MAP, CAPSULE_IDX, CAPSULE_WEIGHTS, CAPSULE_EVERY, CAPSULE_CHANCE,
    MASTERY_DEF, AWAKEN, MASTERY_HULLS,
    RIFT, HIDDEN_ITEMS, HIDDEN_MAP, EQUIP_STAT_TEXT
  };
})(window);
