# 로뎀세무법인 명함 제작

GitHub Pages로 공개되는 정적 웹 앱입니다. 원본 명함(52×92mm, 재단 50×90mm + 사방 1mm) 레이아웃을 고정하고 뒷면 정보를 편집해 PNG/PDF로 내보냅니다.

- 접속 비밀번호 입력, 5회 틀리면 해당 브라우저에서 차단 (해제: 브라우저 사이트 데이터 삭제)
- 앞면: 고정 / 뒷면: 이름·지점·직함, 연락처 항목 추가·삭제·순서변경·줄바꿈
- 내보내기: 앞면/뒷면/전체 PNG(300·600dpi, 전체는 ZIP), 앞면/뒷면/전체 PDF(벡터, 전체는 1파일 2페이지)
- 폰트: Pretendard 1.3.9 (jsDelivr), 텍스트는 opentype.js로 아웃라인 변환

## Airtable 연동 (토큰 없음)
'전체고객 및 직원관리 › 직원' 테이블의 버튼 필드(URL 열기)가 직원 정보를 URL로 넘기면, 비밀 키(`k`)가 맞으면 비밀번호 없이 명함을 그리고 **뒷면 PNG(가로 720px) 다운로드** 버튼을 보여줍니다.

버튼 URL 수식:
```
"https://jdlaboratory.github.io/rodem-business-card/?name=" & ENCODE_URL_COMPONENT({직원명} & "")
& "&branch=" & ENCODE_URL_COMPONENT({지점} & "")
& "&rank=" & ENCODE_URL_COMPONENT({직급} & "")
& "&team=" & ENCODE_URL_COMPONENT({팀} & "")
& "&direct=" & ENCODE_URL_COMPONENT({직통번호} & "")
& "&mobile=" & ENCODE_URL_COMPONENT({업무용폰} & "")
& "&email=" & ENCODE_URL_COMPONENT({이메일} & "")
& "&fax=" & ENCODE_URL_COMPONENT({팩스번호} & "")
& "&k=<비밀키>"
```
- `<비밀키>`는 저장소에 두지 않음 (코드에는 `URL_KEY_HASH`에 SHA-256 해시만). 키가 없거나 틀리면 비밀번호 화면이 뜸
- 직함: `직급(여러 개면 ' · ') | 팀(지점명 제거)`, 전화: 직통번호(+업무용폰 있으면 `직통번호 | Mobile`)
- 지점별 Tel/Fax/주소는 `js/app.js`의 `BRANCH`에서 수정

## 구조
- `index.html`, `css/style.css`, `js/app.js` — 앱
- `js/kern.js` — Pretendard GPOS 커닝 쌍(라틴/기호) 사전 추출본
- `asset/front_logo.svg` — 앞면 로고, `asset/back_logo_white.svg` — 뒷면 가로형 흰색 로고(원본 PDF에서 추출)

## 레이아웃 수정
`js/app.js`의 `L` 상수(단위 pt)와 `DEFAULT` 초기값을 수정합니다.

> 참고: 정적 사이트의 비밀번호는 클라이언트 측 확인이라 소스를 보면 우회 가능합니다. 민감한 정보는 넣지 마세요.
