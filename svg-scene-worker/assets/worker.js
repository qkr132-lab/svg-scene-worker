// ===== SVG 장면 워커 =====
// R2에 올린 배경 + 캐릭터 그림을, 분위기 효과·의성어·대사창이 붙은 움직이는 SVG 한 장으로 돌려준다.
//
// 장면:     /scene/<배경번호|x>/<캐릭터폴더>/<번호>.svg?fx=효과&s=의성어|의성어&d=대사&n=이름
// 미리보기: /demo/<배경번호|x>/<캐릭터폴더>/<번호>      ← 모든 효과를 한 화면에 늘어놓는다
//
// 준비: 워커 설정 → 바인딩 → R2 버킷을 변수 이름 BUCKET 으로 연결.
// R2 배치: Background/001.webp · <캐릭터폴더>/001.webp  (세 자리 번호. webp·png·jpg 모두 된다)
// 그림은 정사각형 칸(1024)에 들어간다. 배경은 칸을 꽉 채우게 잘리고, 캐릭터는 잘리지 않고 아래에 맞춰 선다.
//
// 평소 고치는 곳
//   ① PRESET_BY_NO · PRESET_BY_BG  번호마다 기본으로 켤 효과
//   ② PRESETS       효과 목록 (조각을 조합해 새 효과를 만든다)
//   ③ 조각 함수     tint · vignette · flash · sparkles · hearts · steam · gloom · peek
// 이미 쓰는 id: ch · bloom · soft · type · pkL · pkR · v · g  (새 조각은 다른 id를 쓴다)

const W = 1024;          // 내부 좌표 크기
const OUT = 720;         // 채팅창 표시 폭
const BG_FOLDER = 'Background';
const EXTS = ['webp', 'png', 'jpg'];

// ① 캐릭터 번호 → 기본 효과. 자기 번호표에 맞춰 고친다.
const PRESET_BY_NO = { 1: 'calm', 2: 'happy', 3: 'shock', 4: 'anger' };
// 배경 번호 → 기본 효과(벚꽃길·달밤처럼 장소에 붙는 분위기). 캐릭터 번호에 정한 효과가 없을 때만 쓰인다.
const PRESET_BY_BG = {};

// ── 도구 ─────────────────────────────────────────────
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad3 = (n) => String(n).padStart(3, '0');
const f = (n) => +n.toFixed(1);
// 같은 주소는 늘 같은 배치가 나오게 하는 난수(새로 고칠 때마다 반짝이 위치가 바뀌면 어색하다)
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── ③ 조각 ───────────────────────────────────────────
// 화면 전체에 색을 한 겹 깐다(분위기 색)
const tint = (color, op) => `<rect width="${W}" height="${W}" fill="${color}" opacity="${op}"/>`;

// 가장자리만 물들인다. pulse={v:'.7;1;.7', d:2.4}를 주면 맥동한다
function vignette(id, color, op, pulse) {
  const anim = pulse ? `<animate attributeName="opacity" values="${pulse.v}" dur="${pulse.d}s" repeatCount="indefinite"/>` : '';
  return `<radialGradient id="${id}" r=".75"><stop offset=".45" stop-color="${color}" stop-opacity="0"/><stop offset="1" stop-color="${color}" stop-opacity="${op}"/></radialGradient><rect width="${W}" height="${W}" fill="url(#${id})">${anim}</rect>`;
}

// 한 번 번쩍. values는 불투명도 흐름(예: '.35;0;0'), keyTimes는 그 시점(0~1)
const flash = (color, values, keyTimes, dur) =>
  `<rect width="${W}" height="${W}" fill="${color}" opacity="0"><animate attributeName="opacity" values="${values}" keyTimes="${keyTimes}" dur="${dur}s" repeatCount="1"/></rect>`;

// 위치 이동(흔들림·튐). values는 'x y;x y;…'
const move = (values, dur, rep = 1, keyTimes = '') =>
  `<animateTransform attributeName="transform" type="translate" values="${values}" dur="${dur}s" repeatCount="${rep}"${keyTimes ? ` keyTimes="${keyTimes}"` : ''}/>`;

// 화면 확대. fill='freeze'면 끝 크기로 멈춘다
const zoom = (values, dur, keyTimes = '') =>
  `<animateTransform attributeName="transform" type="scale" values="${values}" dur="${dur}s" repeatCount="1" fill="freeze"${keyTimes ? ` keyTimes="${keyTimes}"` : ''}/>`;

// 네 갈래 반짝이
function sparkles(r, { n = 6, colors = ['#fff', '#fff1c4'], size = [12, 28], dur = 2.4 } = {}) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = f(80 + r() * 864), y = f(80 + r() * 700), k = f(size[0] + r() * (size[1] - size[0])), b = f(r() * dur);
    s += `<path transform="translate(${x} ${y})" d="M0,${-k}Q0,0 ${k},0Q0,0 0,${k}Q0,0 ${-k},0Q0,0 0,${-k}Z" fill="${colors[i % colors.length]}" opacity="0"><animate attributeName="opacity" values="0;1;0" dur="${dur}s" begin="${b}s" repeatCount="indefinite"/></path>`;
  }
  return s;
}

// 떠오르는 하트
function hearts(r, { n = 4, size = [40, 70], dur = 3, color = '#ff6fa8' } = {}) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = f(120 + r() * 784), y = f(420 + r() * 380), k = f(size[0] + r() * (size[1] - size[0])), b = f(r() * dur);
    s += `<g opacity="0"><animateTransform attributeName="transform" type="translate" values="${x} ${y};${x} ${f(y - 220)}" dur="${dur}s" begin="${b}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;.85;0" dur="${dur}s" begin="${b}s" repeatCount="indefinite"/><path transform="scale(${k})" d="M0,.9C-1.4,-.1 -.7,-1.1 0,-.35C.7,-1.1 1.4,-.1 0,.9Z" fill="${color}"/></g>`;
  }
  return s;
}

// 아래에서 피어오르는 김
function steam(r, { n = 6, color = '#fff', op = .35, dur = 5 } = {}) {
  let s = `<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="26"/></filter><g filter="url(#soft)">`;
  for (let i = 0; i < n; i++) {
    const x = f(60 + r() * 904), rx = f(90 + r() * 110), d = f(dur * (.8 + r() * .5)), b = f(r() * dur);
    s += `<ellipse cx="${x}" rx="${rx}" ry="${f(rx * .7)}" fill="${color}" opacity="0"><animate attributeName="cy" values="1000;520" dur="${d}s" begin="${b}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;${op};0" dur="${d}s" begin="${b}s" repeatCount="indefinite"/></ellipse>`;
  }
  return s + '</g>';
}

// 위에서 내려앉는 어둠
const gloom = (id, color = '#0e1a4a', op = .55) =>
  `<linearGradient id="${id}" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="${op}"/><stop offset=".7" stop-color="${color}" stop-opacity="0"/></linearGradient><rect width="${W}" height="${W}" fill="url(#${id})"><animate attributeName="opacity" values=".7;1;.7" dur="3s" repeatCount="indefinite"/></rect>`;

// 문틈으로 엿보는 구도: 양옆을 검게 가리고 가운데 틈만 남긴다
function peek(gap = 360) {
  const l = (W - gap) / 2;
  return `<linearGradient id="pkL"><stop offset=".86" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient><linearGradient id="pkR"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".14" stop-color="#000"/></linearGradient>`
    + `<rect x="-40" width="${l + 60}" height="${W}" fill="url(#pkL)"><animate attributeName="x" values="-40;-28;-40" dur="5s" repeatCount="indefinite"/></rect>`
    + `<rect x="${W - l - 20}" width="${l + 60}" height="${W}" fill="url(#pkR)"/>`;
}

// ── ② 효과 목록 ──────────────────────────────────────
// 각 효과는 아래 자리 중 필요한 것만 채운다.
//   under 그림 위에 까는 색 · char 캐릭터의 움직임 · cam 화면 확대 · shake 화면 흔들림 · over 맨 위 효과
//   glow  {v, d}: 그림의 밝은 부분만 번지며 맥동(도형 없이 그림 자체가 빛난다)
const PRESETS = {
  calm: () => ({}),
  happy: (r) => ({ under: tint('#fff0d6', .08), over: vignette('v', '#ffcf8a', .22) + sparkles(r, { n: 7 }) }),
  warm: (r) => ({ under: tint('#ff8fb8', .12), over: vignette('v', '#ff5fa0', .36) + hearts(r, { n: 3 }) + sparkles(r, { n: 4, colors: ['#ffd1e3', '#fff'] }) }),
  shock: () => ({ shake: move('0 0;-18 0;15 0;-9 0;4 0;0 0', .5), over: flash('#fff', '.35;0;0', '0;.3;1', .6) }),
  anger: () => ({ shake: move('0 0;-12 0;10 0;-6 0;0 0', .45), over: flash('#d0102a', '0;.24;0;.18;0', '0;.15;.4;.65;1', 1.2) + vignette('v', '#7a0010', .45) }),
  fear: () => ({ under: tint('#05060f', .42), char: move('0 0;-3 0;3 0;0 0', .18, 10), over: vignette('v', '#1a2a6a', .7, { v: '.8;1;.8', d: 2.2 }) + gloom('g') }),
  sad: () => ({ under: tint('#0b1a3d', .4), over: vignette('v', '#050b20', .6) }),
  sleepy: () => ({ under: tint('#0d1838', .26), char: move('0 0;0 6;0 0', 4, 'indefinite'), over: vignette('v', '#070d24', .48) }),
  bath: (r) => ({ over: steam(r, { n: 8, op: .45 }) + sparkles(r, { n: 5, colors: ['#fff', '#e8f7ff'] }) }),
  hit: () => ({ under: tint('#1a0000', .3), shake: move('0 0;-6 0;6 0;-4 0;4 0;0 0', .24, 3), over: flash('#ff0000', '0;.4;0;0', '0;.1;.4;1', 1) + vignette('v', '#600', .7) }),
  attack: () => ({ cam: zoom('1.12;1.04;1.04', 1.2, '0;.15;1'), shake: move('0 0;-30 10;26 -8;-16 6;8 -2;0 0', .5), over: flash('#fff', '.45;0;0', '0;.2;1', .8) }),
  glow: (r) => ({ glow: { v: '.25;.85;.25', d: 2.6 }, over: sparkles(r, { n: 4 }) }),
  heat: (r) => ({ under: tint('#3a0020', .16), over: vignette('v', '#ff2a7a', .45, { v: '.6;1;.6', d: 2.4 }) + steam(r, { n: 6 }) + hearts(r, { n: 4, dur: 3.5 }) }),
  rhythm: (r) => ({ char: move('0 0;0 -14;0 3;0 0', .7, 'indefinite'), over: vignette('v', '#ff2a7a', .4, { v: '.6;1;.6', d: .7 }) + hearts(r, { n: 5, dur: 1.6 }) }),
  afterglow: (r) => ({ under: tint('#2a0718', .35), over: vignette('v', '#ff5fa0', .42) + steam(r, { n: 6, op: .3, dur: 8 }) }),
  peek: () => ({ over: peek() }),
};

// ── 글자 ─────────────────────────────────────────────
function sfxLayer(list) {
  return list.map((t, i) => {
    const x = 110 + i * 300, y = 170 + (i % 2) * 90;
    return `<text x="${x}" y="${y}" transform="rotate(-8 ${x} ${y})" font-size="46" font-weight="700" font-style="italic" fill="#fff" stroke="#000" stroke-width="6" paint-order="stroke" opacity=".4"><animate attributeName="opacity" values=".35;.85;.35" dur="1.6s" begin="${i * .4}s" repeatCount="indefinite"/>${esc(t)}</text>`;
  }).join('');
}

// 대사창: 이름표 + 타자 치듯 나타나는 한 줄
function dialogueLayer(line, name) {
  if (!line) return '';
  const tag = name ? `<rect x="60" y="786" width="${40 + name.length * 34}" height="50" rx="12" fill="#ff5fa0"/><text x="80" y="822" font-size="30" font-weight="700" fill="#fff">${esc(name)}</text>` : '';
  return `<g opacity="0"><animate attributeName="opacity" from="0" to="1" begin=".3s" dur=".4s" fill="freeze"/>
<rect x="40" y="824" width="944" height="160" rx="18" fill="#000" fill-opacity=".62"/>${tag}
<clipPath id="type"><rect x="70" y="860" height="100" width="0"><animate attributeName="width" from="0" to="900" begin=".7s" dur="${f(Math.max(.6, line.length * .07))}s" fill="freeze"/></rect></clipPath>
<text x="80" y="928" font-size="34" font-weight="500" fill="#fff" clip-path="url(#type)">${esc(line)}</text></g>`;
}

// ── 조립 ─────────────────────────────────────────────
// 겹 순서: 배경 → under → 캐릭터(+빛 번짐) → over → 의성어 → 대사창. 글자는 흔들림 바깥에 둔다(읽을 수 있게).
function buildSVG({ bgURI, charURI, presetName, seed, sfx, line, name }) {
  const p = (PRESETS[presetName] || PRESETS.calm)(rng(seed));
  const glow = p.glow
    ? `<filter id="bloom" x="-10%" y="-10%" width="120%" height="120%"><feComponentTransfer><feFuncR type="linear" slope="3" intercept="-1.7"/><feFuncG type="linear" slope="3" intercept="-1.7"/><feFuncB type="linear" slope="3" intercept="-1.7"/></feComponentTransfer><feGaussianBlur stdDeviation="16"/></filter><use href="#ch" filter="url(#bloom)" style="mix-blend-mode:screen" opacity="0"><animate attributeName="opacity" values="${p.glow.v}" dur="${p.glow.d}s" repeatCount="indefinite"/></use>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" width="${OUT}" height="${OUT}" font-family="sans-serif">
<g>${p.shake || ''}
<g transform="translate(${W / 2} ${W / 2})"><g>${p.cam || ''}<g transform="translate(${-W / 2} ${-W / 2})">
${bgURI ? `<image href="${bgURI}" width="${W}" height="${W}" preserveAspectRatio="xMidYMid slice"/>` : ''}
${p.under || ''}
<g opacity="0"><animate attributeName="opacity" from="0" to="1" dur=".5s" fill="freeze"/><g>${p.char || ''}
<image id="ch" href="${charURI}" width="${W}" height="${W}" preserveAspectRatio="xMidYMax meet"/>${glow}</g></g>
</g></g></g>
${p.over || ''}
</g>
${sfxLayer(sfx)}${dialogueLayer(line, name)}
</svg>`;
}

// ── R2에서 그림 꺼내기 ───────────────────────────────
// 그림으로 불린 SVG는 바깥 주소의 그림을 못 부른다. 그래서 글자(data URI)로 바꿔 안에 박는다.
const MIME = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg' };
async function dataURI(env, folder, no) {
  for (const ext of EXTS) {
    const obj = await env.BUCKET.get(`${folder}/${no}.${ext}`);
    if (!obj) continue;
    const bytes = new Uint8Array(await obj.arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return `data:${MIME[ext]};base64,${btoa(bin)}`;
  }
  return null;
}
const has = (table, key) => Object.prototype.hasOwnProperty.call(table, key);

const ROUTE = /^\/(scene|demo)\/(x|\d{1,3})\/([A-Za-z0-9_-]+)\/(\d{1,3})(?:\.svg)?$/i;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const m = decodeURIComponent(url.pathname).match(ROUTE);
    if (!m) return new Response('not found', { status: 404 });
    if (!env.BUCKET) return new Response('R2 바인딩이 없습니다. 워커 설정 → 바인딩에서 R2 버킷을 변수 이름 BUCKET 으로 연결하세요.', { status: 500, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    const bgRaw = m[2].toLowerCase() === 'x' ? 'x' : pad3(m[2]);
    const folder = m[3];
    const no = pad3(m[4]);

    // 미리보기: 모든 효과를 한 화면에. ?fx=이름,이름 을 붙이면 그 효과만 보여 준다
    if (m[1].toLowerCase() === 'demo') {
      const only = (url.searchParams.get('fx') || '').toLowerCase().split(',').filter((k) => has(PRESETS, k));
      const cells = (only.length ? only : Object.keys(PRESETS)).map((k) => `<figure><img src="/scene/${bgRaw}/${folder}/${no}.svg?fx=${k}&amp;s=${encodeURIComponent(k)}" width="320" height="320" loading="lazy"><figcaption>fx=${k}</figcaption></figure>`).join('');
      return new Response(`<!doctype html><meta charset="utf-8"><title>효과 미리보기</title><style>body{margin:16px;background:#111;color:#eee;font-family:sans-serif;display:flex;flex-wrap:wrap;gap:12px}figure{margin:0}figcaption{padding:4px 0;font-size:14px}</style>${cells}`, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    }

    const [bgURI, charURI] = await Promise.all([
      bgRaw === 'x' ? null : dataURI(env, BG_FOLDER, bgRaw),
      dataURI(env, folder, no),
    ]);
    if (!charURI) return new Response(`image not found: ${folder}/${no}`, { status: 404 });

    // 주소의 _ 는 띄어쓰기로 읽는다(주소에 빈칸이 있으면 채팅창에서 그림이 깨지므로 챗봇은 _ 로 쓴다)
    const q = (k, max) => (url.searchParams.get(k) || '').replace(/_/g, ' ').trim().slice(0, max);
    const fx = q('fx', 20).toLowerCase();
    // 우선순위: 주소의 fx → 캐릭터 번호 → 배경 번호. calm(효과 없음)으로 적힌 번호는 배경 효과에 자리를 내준다.
    const pick = [PRESET_BY_NO[+no], bgRaw === 'x' ? '' : PRESET_BY_BG[+bgRaw]].find((k) => k && k !== 'calm' && has(PRESETS, k));
    const presetName = has(PRESETS, fx) ? fx : (pick || 'calm');
    const sfx = q('s', 60).split('|').map((t) => t.trim().slice(0, 16)).filter(Boolean).slice(0, 3);
    let seed = +no;
    for (const c of folder) seed = (seed * 31 + c.charCodeAt(0)) | 0;

    return new Response(buildSVG({ bgURI, charURI, presetName, seed, sfx, line: q('d', 24), name: q('n', 8) }), {
      headers: {
        'content-type': 'image/svg+xml; charset=utf-8',
        'cache-control': 'public, max-age=300',
        'access-control-allow-origin': '*',
      },
    });
  },
};
