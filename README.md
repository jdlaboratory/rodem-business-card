# 로뎀세무법인 명함 제작

GitHub Pages로 공개되는 정적 웹 앱입니다. 원본 명함(52×92mm, 재단 50×90mm + 사방 1mm) 레이아웃을 고정하고 뒷면 정보를 편집해 PNG/PDF로 내보냅니다.

- 접속 비밀번호 입력, 5회 틀리면 해당 브라우저에서 차단 (해제: 브라우저 사이트 데이터 삭제)
- 앞면: 고정 / 뒷면: 이름·지점·직함, 연락처 항목 추가·삭제·순서변경·줄바꿈
- 내보내기: 앞면/뒷면/전체 PNG(300·600dpi, 전체는 ZIP), 앞면/뒷면/전체 PDF(벡터, 전체는 1파일 2페이지)
- 폰트: Pretendard 1.3.9 (jsDelivr), 텍스트는 opentype.js로 아웃라인 변환

## Airtable 연동
`?rec=<레코드ID>`로 열면 '전체고객 및 직원관리 › 직원' 레코드를 읽어 뒷면을 채우고, 600dpi 뒷면 PNG를 `명함이미지` 필드에 업로드합니다(기존 첨부는 교체).

- Airtable 버튼 필드 → 동작 "URL 열기", 수식: `"https://jdlaboratory.github.io/rodem-business-card/?rec=" & RECORD_ID()`
- 버튼(?rec=)으로 열면 비밀번호 생략. 공용 토큰은 설정 링크 `.../rodem-business-card/#token=<토큰>` 을 각 브라우저에서 한 번 열어 저장 (토큰은 저장소에 넣지 않음)
- 직함: `직급(여러 개면 ' · ') | 팀(지점명 제거)`, 전화: 직통번호(+업무용폰 있으면 `직통번호 | Mobile`)
- 지점별 Tel/Fax/주소는 `js/app.js`의 `BRANCH`, 필드 ID는 `AT` 상수에서 수정

## 구조
- `index.html`, `css/style.css`, `js/app.js` — 앱
- `js/kern.js` — Pretendard GPOS 커닝 쌍(라틴/기호) 사전 추출본
- `asset/front_logo.svg` — 앞면 로고, `asset/back_logo_white.svg` — 뒷면 가로형 흰색 로고(원본 PDF에서 추출)

## 레이아웃 수정
`js/app.js`의 `L` 상수(단위 pt)와 `DEFAULT` 초기값을 수정합니다.

> 참고: 정적 사이트의 비밀번호는 클라이언트 측 확인이라 소스를 보면 우회 가능합니다. 민감한 정보는 넣지 마세요.
