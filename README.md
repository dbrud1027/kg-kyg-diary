# 나의 토벌 일기

> 귀엽지만 현실적인 노동, 소소한 보상, 짠함과 따뜻함.
> 오늘 하루에 대한 질문 4개에 답하면 AI가 **그림일기 한 페이지**를 만들어 주는 모바일 웹앱.

## 주요 기능

| 기능 | 설명 |
| --- | --- |
| Q&A 작성 | 4단계 질문 (노동 유형 · 기억에 남는 사건 · 멘탈 상태 · 작은 보상), 1분 안에 작성 |
| 2단계 AI 파이프라인 | ① 글 모델이 답변을 분석해 테마 JSON + 영어 이미지 프롬프트 생성 → ② `gpt-image-2.6-sunburst`로 1:1 일러스트 생성 |
| 랜덤 주인공 | 세 친구(하양이 · 파랑귀 · 노랑이) 중 한 명이 매일 랜덤으로 그림의 주인공이 되어 상황에 맞는 포즈/표정을 지음 |
| 동적 일기장 테마 | 멘탈 상태(Q3)에 따라 종이 질감·테두리·스티커·잉크색, 노동 유형(Q1)에 따라 노동 확인 도장이 바뀜 |
| 마음 날씨 | AI가 맑음/흐림/비/무지개 중 오늘의 마음 날씨를 결정 |
| 저장 / 공유 | 일기장 페이지를 PNG로 저장, Web Share API로 공유 |
| 아카이빙 | 월간 감정 캘린더(기분/그림 보기), 노동 도감(도장·스티커 수집, 통계) |
| 노동 보수 & 랭크 | 일기를 쓸 때마다 가상의 노동 보수(원)가 쌓이고, 풀 뽑기 검정 5급 → 토벌 마스터로 승급 |

### 테마 매핑

| Q3 멘탈 | themeCode | 종이 | 잉크 | 스티커 |
| --- | --- | --- | --- | --- |
| 씩씩함 (우라!) | `cream_grid` | 크림 모눈종이 + 노랑/분홍 테두리 | 진한 갈색 | 별, 알통, 주먹밥, 반짝 |
| 행복함 (하아~) | `pink_grid` | 크림 모눈종이 + 분홍 테두리 | 로즈 브라운 | 하트, 꽃, 푸딩, 반짝 |
| 눈물 그렁그렁 (으앙…) | `rain_blue` | 하늘색 빗방울 + 구겨진 종이 | 짙은 남색 | 빗방울, 우산, 밴드, 휴지 |
| 영혼 가출 (멍…) | `foggy_beige` | 회빛 베이지 + 흐릿한 외곽선 | 회색 | 영혼, 소용돌이, 구름, 찻잔 |

| Q1 노동 | 도장 | 기본 보수 |
| --- | --- | --- |
| 풀 뽑기 | 초록 원형 "수고했어" | 1,200원 |
| 토벌 | 빨강 톱니 "토벌 완료!" | 3,500원 |
| 보수 날 | 금색 사각 "보수 수령!" | 5,000원 |
| 휴식 | 파랑 구름 "휴식 최고" | 500원 |

도장 문구는 AI가 상황에 맞게 바꿔 찍어 줍니다. 눈물 위로금·영혼 회수 수당·연속 기록 수당 같은 보너스도 있어요.

## 시작하기

```bash
npm install
npm run dev        # http://localhost:5173
```

1. `.env.local` 의 `OPENAI_API_KEY=` 에 OpenAI 키를 넣습니다. (git 에 올라가지 않아요)
   서버를 다시 켤 필요 없이 바로 반영됩니다.
2. `오늘 일지 쓰기` → 질문 4개에 답하면 AI 그림일기가 자동으로 완성됩니다. 사용자는 키를 입력하지 않아요.
3. 서버에 키가 없으면 자동으로 체험용(데모) 일기장이 만들어집니다.

### OpenAI 키는 서버에만 있어요

- 브라우저는 `/api/analyze`, `/api/image` 만 호출하고, 키는 서버(`functions/diaryApi.js`)에서만 씁니다.
  - 로컬: Vite 개발 서버 미들웨어가 `.env.local` 의 키 사용
  - 배포: Firebase Functions `api` 가 Secret Manager 의 `OPENAI_API_KEY` 사용 (아이돌 메이커와 같은 비밀값)
- 모델·크기·글자 수는 서버가 고정하고, 그림 요청은 IP당 시간당 `RATE_LIMIT_PER_HOUR`(기본 30)회로 제한해 키가 남용되지 않게 합니다.
- 모델: 글 `gpt-5.6-terra`, 그림 `gpt-image-2.6-sunburst`. 계정에서 쓸 수 없으면 서버가 다음 후보 모델로 자동 전환합니다. (`.env.local` 에서 바꿀 수 있음)

### 배포 (Firebase Hosting + Functions)

```bash
npm i -g firebase-tools && firebase login
firebase hosting:sites:create kg-kyg-labor-diary   # 처음 한 번 (아이돌 메이커 사이트를 덮어쓰지 않도록 별도 사이트)
firebase functions:secrets:set OPENAI_API_KEY      # 이미 있으면 생략
firebase deploy --only hosting,functions
```

## Firebase 연동 (나중에)

코드는 이미 준비되어 있고, 환경 변수만 넣으면 IndexedDB 대신 Firebase에 저장됩니다.

1. Firebase 콘솔에서 웹 앱 생성 → **Authentication > 익명 로그인** 사용 설정, **Firestore**, **Storage** 생성
2. `.env.example`을 `.env.local`로 복사하고 `VITE_FIREBASE_*` 값 입력
3. 규칙 배포: `firebase deploy --only firestore:rules,storage`
4. 저장된 그림을 PNG로 내보내려면 Storage 버킷에 CORS 설정:
   `gsutil cors set cors.json gs://<your-bucket>` (cors.json의 origin 수정)
5. 호스팅: `npm run build && firebase deploy --only hosting`

데이터 구조

```
users/{uid}/diaries/{YYYY-MM-DD}   (Firestore: 답변, 분석 JSON, 보수, 캐릭터 등)
users/{uid}/diaries/{YYYY-MM-DD}.jpg (Storage: 그림)
```

## 폴더 구조

```
src/
  data/        질문·보상, 캐릭터 설정, 테마/도장/스티커 매핑
  lib/         openai(2단계 파이프라인), pipeline, rewards, storage(IndexedDB/Firebase), exportImage
  components/  DiaryPage(동적 일기장), Stamp, Stickers, Icons, SettingsModal, DiaryViewer, BottomNav
  screens/     Home, Write(Q&A), Generating, Calendar, Collection(도감)
  styles/      global.css, diary.css(테마)
public/images  GPT로 생성한 공통 UI 일러스트 (hero, loading, empty, icon)
```

## 저작권 메모

- `references/`, `functions/refs/` 의 원본 캐릭터 참고 이미지는 `.gitignore`로 저장소에서 제외됩니다.
- 원작 캐릭터가 그려진 앱 이미지(`public/images/hero.png`, `char-*.png`, `loading.png`, `empty.png`, `icon.png`, `ui/mood-*.png`, 파비콘)도 공개 저장소에는 올리지 않고 로컬에만 둡니다. 저장소를 새로 받으면 이 파일들을 직접 넣어야 그림이 보입니다.
