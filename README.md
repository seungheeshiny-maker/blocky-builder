# Blocky Builder Online

프로토타입 v2 (2026-12-22) — 화면 기획안 2026. 12. 22 기준.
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
| `tools/convert.py` | 엑셀 → `data.js` 변환기 |
| `img/` · `bgm/` | 블로키 그림, 배경음악 |

## 내용을 고칠 때
1. `content/`의 엑셀을 고친다 (새 권은 `BB_권_콘텐츠데이터_*.xlsx` 이름으로 추가).
2. `python3 tools/convert.py` 를 실행한다 (openpyxl 필요).
3. `index.html`의 `?v=` 숫자를 바꿔 올린다 (기기에 남은 예전 파일 대신 새 파일을 받게 함).
