# Blocky Builder Online

프로토타입 v2 (2026-12-30) — 화면 기획안 2026. 12. 22 기준. Blocky Time은 '장면 유형' 형식(콘텐츠 데이터 v4).
https://seungheeshiny-maker.github.io/blocky-builder/

- 들어 있는 유닛: 1-1 Unit 1, 4-1 Unit 4, 6-1 Unit 4 (프로토타입에서는 순서 잠금 없이 모두 열려 있음)
- 게임: Block Rain, Blocky Quiz (Tower Rush는 확인 중)
- 이전 프로토타입(큐비, 1-1 Unit 1): `v1.html`

## 파일
| 파일 | 내용 |
|---|---|
| `index.html` · `app.css` · `app.js` | 앱. 플레이어는 하나이고 내용은 데이터에서 읽는다 |
| `data.js` | 엑셀에서 변환한 데이터. 직접 고치지 않는다 |
| `content/` | 원본 엑셀 — 권별 콘텐츠 데이터, Blocky Quiz 용어 목록 |
| `lib.js` | 엑셀 변환·검사 규칙, 대사 속 영어 자동 인식. 앱과 변환기가 함께 쓴다 |
| `tools/build.js` | 엑셀 → `data.js` 변환기 (`lib.js` 사용) |
| `vendor/xlsx.mini.min.js` | 엑셀 읽기 도구(SheetJS) |
| `img/` · `bgm/` | 블로키 그림, 배경음악 |

## 내용을 고칠 때
1. `content/`의 엑셀을 고친다 (새 권은 `BB_권_콘텐츠데이터_*.xlsx` 이름으로 추가).
2. `node tools/build.js` 를 실행한다. 검사 결과(오류·주의)가 함께 나온다.
3. `index.html`의 `?v=` 숫자를 바꿔 올린다 (기기에 남은 예전 파일 대신 새 파일을 받게 함).

## 엑셀 미리보기
앱 첫 화면의 "엑셀 미리보기"에 콘텐츠 엑셀을 올리면, 검사 결과를 보여 주고 그 내용으로 바로 재생한다. 저장소에 올리지 않고 자기 컴퓨터에서 확인할 때 쓴다. 새로 고치면 원래 내용으로 돌아간다.
