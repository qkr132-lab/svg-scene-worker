# SVG 장면 워커

롤플레이 챗봇이 그림 주소 한 줄만 출력하면, 배경과 캐릭터가 합쳐지고 효과·의성어·대사창이 움직이는 그림이 채팅창에 뜨게 하는 방법입니다. Cloudflare Workers와 R2를 씁니다.

코딩은 몰라도 됩니다. 이 저장소의 파일을 AI에게 주면 AI가 한 단계씩 안내합니다.

## 쓰는 법

**Claude**
`svg-scene-worker.skill`을 내려받아 스킬로 추가한 뒤 "움직이는 SVG 장면 만들고 싶어"라고 말합니다.

**제미니·GPT 등 다른 AI**
아래 세 파일을 첨부하고 "이 문서대로 처음부터 안내해 줘"라고 말합니다.

- `svg-scene-worker/SKILL.md`
- `svg-scene-worker/references/effects.md`
- `svg-scene-worker/assets/worker.js`

**직접 읽고 따라 하기**
`가이드라인.md`를 봅니다.

## 준비물

- Cloudflare 계정 (무료 요금제로 시작할 수 있습니다. 각자 자기 계정을 만듭니다.)
- 그림: 배경 몇 장, 캐릭터 몇 장 (`webp`·`png`·`jpg`, 정사각형 권장, 세 자리 번호 이름 `001.webp`)

## 들어 있는 것

| 파일 | 내용 |
|---|---|
| `svg-scene-worker/assets/worker.js` | 바로 붙여 넣는 워커 코드. 기본 효과 16종, 의성어, 타자 치듯 나오는 대사창, 효과 미리보기 화면 |
| `svg-scene-worker/SKILL.md` | AI가 따라가는 안내 순서, 챗봇 지침 문구 틀, 문제 해결표 |
| `svg-scene-worker/references/effects.md` | 어떤 장면에 어떤 효과가 어울리는지, 색·박자 기준, 새 효과를 만드는 법 |
| `가이드라인.md` | 사람이 읽는 설명서 |

## 주소 모양

```
https://<내 워커 주소>/scene/<배경번호|x>/<캐릭터폴더>/<번호>.svg?fx=효과&s=의성어&d=대사&n=이름
https://<내 워커 주소>/demo/<배경번호|x>/<캐릭터폴더>/<번호>      ← 내 그림에 모든 효과를 한 화면으로
```

기본 효과: `calm` `happy` `warm` `shock` `anger` `fear` `sad` `sleepy` `bath` `hit` `attack` `glow` `heat` `rhythm` `afterglow` `peek`

## 미리 알아 둘 것

- 플랫폼에 따라 SVG 그림을 막거나 정지 그림으로 바꾸는 곳이 있습니다. 먼저 주소 하나로 시험해 보세요.
- 워커 주소를 아는 사람은 누구나 그 그림을 볼 수 있습니다. 공개돼도 되는 그림만 올리세요.
- 성인용 그림은 Cloudflare 약관과 쓰는 플랫폼의 규정을 직접 확인하세요.
- 비밀번호와 API 토큰은 AI에게도, 누구에게도 주지 마세요.
- Cloudflare 대시보드의 메뉴 이름은 가끔 바뀝니다. 못 찾으면 지금 보이는 메뉴 이름을 AI에게 불러 주세요.
