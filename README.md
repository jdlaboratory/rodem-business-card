# 로뎀세무법인 명함 제작

GitHub Pages로 공개되는 정적 웹 앱입니다. 원본 명함(52×92mm, 재단 50×90mm + 사방 1mm) 레이아웃을 고정하고 뒷면 정보를 편집해 Airtable에 PNG/PDF로 저장합니다.

- 접속 비밀번호 입력, 5회 틀리면 해당 브라우저에서 차단 (해제: 브라우저 사이트 데이터 삭제)
- 앞면: 고정 / 뒷면: 이름·지점·직함, 연락처 항목 추가·삭제·순서변경·줄바꿈
- 폰트: Pretendard 1.3.9 (jsDelivr), 텍스트는 opentype.js로 아웃라인 변환

## Airtable 연동
'전체고객 및 직원관리 › 직원' 테이블의 버튼 필드(URL 열기)가 직원 정보를 URL로 넘기면, 비밀 키(`k`)가 맞으면 비밀번호 없이 명함을 그립니다.
Airtable 바의 **에어테이블에 저장하기** 버튼을 누르면 해당 레코드(`rec`)에 저장합니다 (기존 첨부는 교체, 업로드가 모두 성공한 뒤 정리).
- `명함이미지` ← 뒷면 PNG (가로 720px)
- `명함PDF` ← 앞면+뒷면 PDF (벡터, 1파일 2페이지)

저장에는 Airtable 개인 액세스 토큰이 필요합니다 (권한 `data.records:read`, `data.records:write`, 이 베이스만).
버튼 수식 끝에 `#token=<토큰>`을 붙이면 버튼을 누를 때마다 자동으로 저장됩니다 (`#` 뒤 값은 서버로 전송되지 않고, 페이지가 읽은 즉시 주소창에서 지움).
수식에 넣지 않으려면 처음 저장할 때 화면에 입력해도 됩니다. 어느 쪽이든 토큰은 저장소(코드)에 넣지 않습니다.
> 수식에 넣은 토큰은 베이스를 볼 수 있는 사람 누구나 확인할 수 있습니다. 권한·범위를 위처럼 최소로 만든 전용 토큰을 쓰세요.

버튼 URL 수식:
```
"https://jdlaboratory.github.io/rodem-business-card/?rec=" & RECORD_ID()
& "&name=" & ENCODE_URL_COMPONENT({직원명} & "")
& "&branch=" & ENCODE_URL_COMPONENT({지점} & "")
& "&rank=" & ENCODE_URL_COMPONENT({직급} & "")
& "&team=" & ENCODE_URL_COMPONENT({팀} & "")
& "&direct=" & ENCODE_URL_COMPONENT({직통번호} & "")
& "&mobile=" & ENCODE_URL_COMPONENT({업무용폰} & "")
& "&email=" & ENCODE_URL_COMPONENT({이메일} & "")
& "&fax=" & ENCODE_URL_COMPONENT({팩스번호} & "")
& "&k=<비밀키>"
& "#token=<토큰>"
```
- `#token=`은 반드시 맨 끝(쿼리 뒤)에 둠. `<비밀키>`는 저장소에 두지 않음 (코드에는 `URL_KEY_HASH`에 SHA-256 해시만). 키가 없거나 틀리면 비밀번호 화면이 뜸
- 직함: `직급(여러 개면 ' · ') | 팀(지점명 제거)`, 전화: 직통번호(+업무용폰 있으면 `직통번호 | Mobile`)
- 지점별 Tel/Fax/주소는 `js/app.js`의 `BRANCH`, 저장 대상 필드 ID는 `AT` 상수에서 수정

## 구조
- `index.html`, `css/style.css`, `js/app.js` — 앱
- `js/kern.js` — Pretendard GPOS 커닝 쌍(라틴/기호) 사전 추출본
- `asset/front_logo.svg` — 앞면 로고, `asset/back_logo_white.svg` — 뒷면 가로형 흰색 로고(원본 PDF에서 추출)

## 레이아웃 수정
`js/app.js`의 `L` 상수(단위 pt)와 `DEFAULT` 초기값을 수정합니다.

> 참고: 정적 사이트의 비밀번호는 클라이언트 측 확인이라 소스를 보면 우회 가능합니다. 민감한 정보는 넣지 마세요.
