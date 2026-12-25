# NEON ZERO v4.0 — CC0 효과음·BGM 출처 및 라이선스

수집일: 2026-12-25 (KST) · 전부 **Creative Commons Zero (CC0 1.0)** — 출처 표기 의무 없음(선택 사항).

## 효과음 원본 (Kenney.nl, CC0 1.0)

공식 페이지의 Download → `kenney.nl/download-link/<asset>` 가 돌려주는 공식 URL로 직접 받은 zip만 사용했다.

| 팩 | 페이지 | 라이선스 | 원본 zip | ogg 수 |
|---|---|---|---|---|
| Sci-fi Sounds (1.0, 2020-10-11) | https://kenney.nl/assets/sci-fi-sounds | CC0 1.0 | 원본 zip 약 5.74MB (`raw/sci-fi-sounds.zip`) | 73 |
| Impact Sounds (1.0, 2019-12-19) | https://kenney.nl/assets/impact-sounds | CC0 1.0 | 원본 zip 약 0.78MB (`raw/impact-sounds.zip`) | 130 |
| Digital Audio | https://kenney.nl/assets/digital-audio | CC0 1.0 | 원본 zip 약 0.97MB (`raw/digital-audio.zip`) | 62 |
| Interface Sounds (1.0, 2020-02-11) | https://kenney.nl/assets/interface-sounds | CC0 1.0 | 원본 zip 약 0.81MB (`raw/interface-sounds.zip`) | 100 |

각 팩 라이선스 파일 원문 요지(4팩 동일):

> License: (Creative Commons Zero, CC0)
> https://creativecommons.org/publicdomain/zero/1.0/
> This content is free to use in personal, educational and commercial projects.
> Support us by crediting Kenney or www.kenney.nl (this is not mandatory)

원본 `License.txt`·`Visit Kenney.url`은 `raw/<pack>/`에 그대로 보관돼 있다.

## 선별·변환 결과

- 29개 파일: `sfx/*.mp3` (총 183.2KB, 총 길이 15.34초) — 이벤트 매핑·원본 파일명·길이·용량·피크 dB는 `manifest.json`의 `sfx` 배열 참고
- v4.0에서 추가 변환한 5종 (브리프 지정: click, deny, buy, dash, sniper):

| 이벤트 | 원본 파일 | 팩 | 길이 | 용량 |
|---|---|---|---|---|
| click | interface-sounds/Audio/toggle_001.ogg | Interface Sounds | 136.4ms | 1.8KB |
| deny | interface-sounds/Audio/error_004.ogg | Interface Sounds | 104.5ms | 1.39KB |
| buy | interface-sounds/Audio/confirmation_003.ogg | Interface Sounds | 322.0ms | 4.0KB |
| dash | interface-sounds/Audio/minimize_002.ogg | Interface Sounds | 258.3ms | 2.62KB |
| sniper | sci-fi-sounds/Audio/laserRetro_003.ogg | Sci-fi Sounds | 254.8ms | 2.62KB |

- 저역이 무거운 SFX(boss / shotgun / rail / nuke / hammer)는 아이폰 스피커에서도 어택이 살아나도록 런타임에서 절차 서브/어택 레이어를 병행 합성한다(원본 파일은 변조하지 않음).
- 게임에는 29개 MP3 전체가 `work/zombie-survivor-2d/js/sfx_pack.js` (base64 data URI 번들, 251,579B)로 포함되어 외부 요청 0건으로 로드된다. 로컬 변환 스크립트: `tools/convert.py` (ffmpeg) → `tools/build_manifest.py` → `tools/build_pack.py`.
- 사용하지 않은 팩 파일은 `raw/<pack>/Audio/`에 그대로 남아 있음
- **BGM은 CC0 파일을 쓰지 않고 v4.0에서 실시간 Web Audio 신스웨이브 엔진으로 합성한다** (외부 오디오 파일 0KB). 아래 BGM 후보 표는 v4.0 사전 조사 기록이며 게임에는 포함되지 않는다.

## BGM 후보 (OpenGameArt.org, 전부 CC0 명시 페이지 확인 — 다운로드 안 함)

| 곡 | 작성자 | 라이선스 | 파일 | 페이지 |
|---|---|---|---|---|
| Cyber Runner Music (synthwave action/SciFi) | Ansimuz | CC0 | zip 22.8MB | https://opengameart.org/content/cyber-runner-music |
| Boss Fight 2 (looped chiptune/synthwave 보스) | ansimuz | CC0 | zip 21.1MB | https://opengameart.org/content/boss-fight-2 |
| Space City (synthwave, loopable, 115bpm) | MintoDog | CC0 | ogg 3.7MB / mp3 4.7MB | https://opengameart.org/content/space-city |
| Space Boss Battle (synthwave 보스, loopable, 175bpm) | MintoDog | CC0 | ogg 3.4MB / mp3 4.2MB | https://opengameart.org/content/space-boss-battle |
| Boss Stage Synth Track (loopable, 31.3s) | killerfishred | CC0 | ogg 549KB | https://opengameart.org/content/boss-stage-synth-track |
| Fast fight / battle music (+ looped) (26.6s) | Ville Nousiainen / mutkanto (looped: XCVG) | CC0 | ogg 502KB / looped wav 4.4MB | https://opengameart.org/content/fast-fight-battle-music · https://opengameart.org/content/fast-fight-battle-music-looped |
| Future Power BGM (loop + intro) | request | CC0 | loop ogg 2.2MB / intro 633KB | https://opengameart.org/content/future-power-bgm-loopable-synthy-adventure |
| Synthwave House Loop | Fupi | CC0 | ogg 1.2MB | https://opengameart.org/content/synthwave-house-loop |
| 8bit Action Boss Battle (+Climax) | MintoDog | CC0 | ogg 1.7MB + 1.5MB | https://opengameart.org/content/8bit-action-boss-battle |
| Boss Battle (loop) | Pro Sensory (Alex McCulloch) | CC0 | mp3 2.5MB | https://opengameart.org/content/boss-battle-loop |

검증용으로 아래 2개만 내려받아 메타데이터를 확인했다(둘 다 페이지에 CC0 명시).
- `bgm_candidates/boss_stage_killerfishred_fight.ogg` — Vorbis stereo 44.1kHz, 31.29s, 549KB (96kbps stereo MP3 변환 시 376KB)
- `bgm_candidates/fastfight_mutkanto_fight.ogg` — Vorbis stereo 44.1kHz, 26.55s, 502KB (96kbps stereo MP3 변환 시 319KB)
- 각각의 `*.96k.mp3`도 함께 있음(용량 실측용)
