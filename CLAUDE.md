@AGENTS.md

# 마법학교의 그리모어 (Witch_Writer)

마녀들의 글을 모으는 공개 아카이브 웹앱. Next.js 16 (App Router, TypeScript, Tailwind CSS 4) + Supabase.

이 문서의 앞부분은 작업 메모, 뒷부분은 사용자가 준 단계별 요구사항 원문이다. 단계끼리 다르면 뒤 단계가 우선한다 (사이트 이름은 2단계, 글 공개 방식과 `/write` 안내 문구는 3단계에서 바뀌었다). 둘이 어긋나면 요구사항 원문을 우선하고, 일부러 다르게 한 곳은 "원문에 더한 결정"에 적는다.

## 명령

- `npm run dev`: 개발 서버
- `npm run lint`: ESLint
- `npm run build`: 타입 검사와 프로덕션 빌드. 작업을 마칠 때마다 에러 0개를 확인한다.

## 구조

- `components/SiteHeader.tsx`: 사이트 이름·영문 부제·소개 문구 상수 `SITE`
- `components/NouveauOrnaments.tsx`: 모든 SVG 장식 (초승달, 덩굴, 카드 아치, 제목 아치, 마름모 구분선)
- `lib/constants.ts`: 카테고리, 글자 수 제한, 페이지 크기
- `lib/validation.ts`: 작성 폼과 API가 함께 쓰는 검증
- `lib/posts.ts`: 공개 글 조회. 응답에 내보내도 되는 컬럼 목록 `PUBLIC_COLUMNS`
- `lib/images.ts` / `lib/prepare-image.ts` / `lib/image-cleanup.ts`: 이미지 규칙 / 브라우저에서 줄이기 / Storage 정리
- `components/PostArticle.tsx`: 공개 상세 페이지의 글 화면
- `app/write/done`: 접수 완료 화면과 관리 링크
- `app/manage/[id]`, `components/ManagePost.tsx`, `lib/pin-auth.ts`: 작성자가 PIN으로 글을 확인·수정·삭제
- `lib/push.ts`, `app/api/admin/push`, `components/PushToggle.tsx`, `public/sw.js`: 관리자 푸시 알림
- `lib/admin-auth.ts`: `x-admin-secret` 검증. 관리 API는 모두 이것을 쓴다.
- `app/manifest.ts`, `public/admin.webmanifest`, `public/icon-*.png`: PWA 설정과 아이콘
- `components/Modal.tsx`: 모든 모달의 바탕
- `lib/admin-client.ts`, `components/Admin*.tsx`: `/admin` 화면
- `supabase/schema.sql`: 새 프로젝트용 전체 스키마. `stage2.sql`~`stage4.sql`: 이미 운영 중인 DB용 변경분. DB를 바꿀 때는 `stage5.sql`처럼 새 파일을 더하고 `schema.sql`에도 반영한다.
- `lib/secrets.ts`: PIN 해시, 비밀값 비교
- `lib/supabase.ts` (anon) / `lib/supabase-admin.ts` (service_role, Route Handler 전용)

## 원문에 더한 결정

- **DB 권한**: 원문의 RLS 정책만으로는 공개 anon 키로 `delete_pin_hash`를 읽고 서버 검증 없이 글을 넣을 수 있다. 정책은 원문대로 두되 `schema.sql`에서 anon/authenticated 권한을 안전한 컬럼의 SELECT로 좁혔다. 쓰기는 service_role만 한다. `posts`에 공개 컬럼을 추가하면 `schema.sql`의 GRANT와 `PUBLIC_COLUMNS`에도 추가한다.
- **PIN 해시**: `SHA-256("글id:PIN")`. 글 id를 솔트로 쓴다. PIN은 1만 가지뿐이라 해시가 새면 바로 풀린다.
- **공감 수**: 동시 요청에도 맞도록 DB 함수 `increment_post_likes`로 올린다.
- **횟수 제한**: `lib/rate-limit.ts`는 프로세스 메모리 기준이다. 서버리스에서는 인스턴스마다 따로 센다.
- **사전 승인제**: `POST /api/posts`가 항상 `pending`으로 저장한다. 공개 조회(`lib/posts.ts`)는 모두 `approved`만 읽고 RLS도 같은 조건으로 막는다. `GET /api/posts`는 없다. 목록은 서버 컴포넌트가 직접 조회한다.
- **image_urls 권한**: 2단계 원문 SQL에는 없지만 `GRANT SELECT (image_urls)`가 있어야 anon이 목록을 읽는다. `stage2.sql`에 넣었다.
- **이미지 위치 정보**: 익명 글이라 EXIF GPS가 새지 않도록 브라우저에서 JPEG로 다시 그려(긴 변 2000px) 올린다. API를 직접 호출한 업로드에는 적용되지 않는다.
- **이미지 주소 검증**: `image_urls`는 우리 버킷의 URL만 받는다. 글을 지울 때 다른 글이 쓰는 이미지는 남긴다.
- **대기 글 미리보기**: 공개 주소에서는 보이지 않으므로 `/admin` 목록에서 제목을 눌러 펼쳐 본다.
- **접수 완료 화면**: `/write` 안에서 바꾸지 않고 `/write/done`으로 이동한다. Cache Components가 페이지 상태를 보존해서, 다시 글을 쓰러 왔을 때 완료 화면이 남는 것을 막는다.
- **하단 안내 문구**: 3단계 문구가 1단계 문구의 내용을 포함하므로 바꿔 넣었다.
- **작성자 글 관리**: 완료 화면이 안내하는 "수정·삭제"를 실제로 할 수 있게 `/manage/[id]`를 두었다. 접수 완료 화면에서 이 관리 링크를 주고, 공개된 글은 상세 페이지의 `수정`으로도 들어간다. PIN을 확인하기 전에는 제목도 보여 주지 않는다. 완료 화면 문구에 "아래 관리 링크"를 더했다.
- **수정하면 다시 승인**: `PATCH /api/posts/[id]`는 항상 `pending`으로 되돌린다. 승인받은 뒤 내용을 바꿔치기하는 것을 막는다.
- **보던 내용만 승인**: 관리자가 읽는 사이 작성자가 고치면, 승인 요청의 `edited_at`이 달라져 409로 멈춘다.
- **PIN 시도 횟수**: 조회·수정·삭제가 한도를 함께 쓰고(`lib/pin-auth.ts`), PIN이 맞은 요청은 세지 않는다.
- **알림 발송 시점**: `after()`로 응답을 보낸 뒤 발송한다. 공개 중이던 글을 작성자가 고쳐 대기로 돌아왔을 때도 알린다.
- **테스트 알림**: 누른 기기에만 보낸다.
- **관리자용 매니페스트**: iPhone 홈 화면 앱에는 주소창이 없어 `/`에서 시작하면 `/admin`에 갈 수 없다. 그래서 `/admin`에만 `public/admin.webmanifest`(시작 주소 `/admin`)를 연결했다.
- **알림을 눌렀을 때**: 열린 `/admin` 탭을 먼저 쓴다. `/write`, `/manage` 탭은 쓰던 글이 사라지므로 옮기지 않고 새 창을 연다.
- **htmlLimitedBots**: Next 기본 목록을 대체하는 값이라 기본 목록 전체에 카카오톡·틱톡 봇을 더했다. Next를 올릴 때 기본 목록이 바뀌었는지 확인한다.
- **태그 검색**: 제목·본문은 부분 일치, 태그는 정확히 일치.

## 주의

- `NEXT_PUBLIC_*` 값은 빌드할 때 코드에 박힌다. 바꾸면 다시 빌드한다.
- Cache Components가 켜져 있다. 요청마다 달라지는 데이터는 `<Suspense>` 안에서 읽는다. 페이지를 떠나도 컴포넌트 상태가 남을 수 있으니 폼과 모달은 직접 비우고 닫는다.
- 숨긴 글의 이미지는 public 버킷에 있어서 주소를 아는 사람은 계속 볼 수 있다. 완전히 내리려면 삭제한다.
- 이미지를 올린 뒤 글 저장에 실패하고 떠나면 쓰이지 않는 파일이 버킷에 남는다.
- 없는 글의 상세 페이지는 스트리밍 때문에 안내 화면은 나오지만 HTTP 상태는 200이다.
- VAPID 키를 바꾸면 기존 구독은 못 쓴다. 다시 빌드하고 기기마다 알림을 다시 켠다.
- `ADMIN_SECRET`을 바꿔도 이미 알림을 켠 기기는 계속 알림을 받는다. 끊으려면 `push_subscriptions`의 행을 지운다.
- 브래스(`#9E824B`)는 장식 선 전용이다. 글자색으로 쓰면 대비가 부족하다.

---

# 1단계 요구사항 원문 (화이트 고딕 × 아르누보)

Next.js (App Router, TypeScript, Tailwind CSS) + Supabase(`@supabase/supabase-js`)로
"마녀들의 글을 모으는 공개 아카이브 웹앱" MVP를 처음부터 끝까지 만든다.

## [1. 디자인 방향: 화이트 톤 고딕 × 아르누보]

무드: 19세기 유럽 오컬트 단행본·알폰스 무하 판화 느낌.
유아틱·네온·보라 그라데이션·귀여운 이모지·반짝이 효과·과한 그림자 절대 금지.

컬러 팔레트 (CSS 변수로 globals.css에 등록):

- 메인 배경: 밝은 알라바스터 화이트 (#FAF9F6)
- 카드 배경: 퓨어 화이트 (#FFFFFF)
- 얇은 선/테두리: 스톤 실버 (#D5D0C6), 보조 선 (#E8E3DA)
- 본문/제목 먹색: 옵시디언 잉크 (#1C1B1A)
- 보조 텍스트: 웜 그레이 (#666058)
- 포인트 1 (장식 선·작은 문양): 뮤트 앤티크 브래스 (#9E824B). 1px 얇은 선으로만 절제 사용
- 포인트 2 (강조 버튼·호버): 딥 옥스블러드 (#3B1E26)

타이포그래피 (next/font/google):

- 영문 디스플레이/장식: Cormorant Garamond (대문자·자간 넉넉히)
- 한글 제목: Gowun Batang 또는 Noto Serif KR
- UI·본문: Pretendard (또는 Noto Sans KR)

아르누보·고딕 디테일 (CSS + 얇은 인라인 SVG):

1. 상단 헤더: 대칭형 편집국 레이아웃. 상·하단 이중 실선(double hairline) + 중앙에 아주 작은 초승달/마름모 1px SVG 문양.
   임시 영문 부제: ARCHIVUM NOCTIS / 한글 사이트명: 그리모어 서가 (components/SiteHeader.tsx에서 쉽게 바꿀 수 있게 상수 분리).
2. 카드 프레임: rounded-none 또는 rounded-[2px]. 상단 양 끝이나 중앙에 미세한 1px 곡선 식물 덩굴(botanical line) 또는 뾰족 아치(gothic arch) 장식.
3. 호버 효과: 그림자 대신 테두리 색만 #9E824B로 부드럽게 전환.
4. 글 상세 페이지(`/posts/[id]`):
   - 본문 첫 글자에 큰 세리프 드롭캡(Drop Cap) 적용
   - 상단 제목 영역에 얇은 아치형 SVG 프레임
   - 구분선은 중앙 마름모 디바이더(─── ◇ ───)
5. 버튼: 평면 사각 고딕 버튼(잉크색 또는 옥스블러드, 1px 테두리).
6. 아이콘: lucide-react 얇은 선 아이콘(strokeWidth={1.25})만 사용. 사이트 UI 내 이모지 사용 금지.

## [2. DB 스키마 & 환경변수]

- `supabase/schema.sql` 파일 생성:

```sql
CREATE TABLE posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  author_name TEXT NOT NULL DEFAULT '익명의 마녀',
  author_link TEXT,
  category TEXT NOT NULL,
  tags TEXT[] DEFAULT '{}',
  delete_pin_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('pending', 'approved')),
  likes INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_posts_status_created ON posts (status, created_at DESC);
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read approved posts"
  ON posts FOR SELECT USING (status = 'approved');
CREATE POLICY "Anyone can insert posts"
  ON posts FOR INSERT WITH CHECK (true);
```

- `.env.local.example` 생성:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ADMIN_SECRET=
```

- `lib/supabase.ts` (브라우저/공개 조회용 anon 클라이언트)와
  `lib/supabase-admin.ts` (서버 Route Handler 전용 service_role 클라이언트) 분리.

## [3. 카테고리 (상수로 관리)]

전체 / 일기·에세이 / 타로·룬 / 허브·원석 / 리추얼 / 스펠·시질 / 꿈·직관 / 자료·번역 / 자유

## [4. 필수 페이지 & API]

1. `/` 메인 피드:
   - 대칭형 아르누보 헤더 + 한 줄 소개 + "글 남기기" 버튼
   - 카테고리 탭 필터 + 제목/본문/태그 검색바 + 최신순/공감순 정렬
   - `status = 'approved'` 글만 카드 리스트로 노출 (제목, 2줄 요약, 카테고리, 작성자, 날짜, 공감 수)
   - 로딩 스켈레톤 & 빈 상태 문구 포함
2. `/write` 글 작성 페이지:
   - 제목, 카테고리, 닉네임(비우면 '익명의 마녀'), SNS/틱톡 링크(선택, http/https 검증), 태그(쉼표 구분), 본문(줄바꿈 보존), 삭제용 4자리 숫자 PIN
   - 저장은 반드시 `POST /api/posts` 서버 Route Handler에서 처리
   - 입력값 검증 + PIN은 Node `crypto` SHA-256으로 해시해 `delete_pin_hash`에 저장 (클라이언트에 평문·해시 절대 노출 금지)
   - 작성 완료 후 `/posts/[id]`로 이동
   - 하단 안내 문구: "개인 의료·법률 조언 및 타인 비방 글은 예고 없이 삭제될 수 있습니다."
3. `/posts/[id]` 글 상세 페이지:
   - 아치형 제목 프레임, 작성자(+선택 SNS 링크), 카테고리, 태그, 작성일, 드롭캡 본문
   - 공감 버튼(`POST /api/posts/[id]/like`), 중복 방지용 localStorage 기록
   - 삭제 버튼: 자체 모달(alert/confirm 금지)에서 4자리 PIN 입력 → `DELETE /api/posts/[id]`에서 해시 대조 후 삭제
   - 링크 복사 버튼 (공유용, 복사 완료 인라인 피드백)
4. `/api/admin` 간단 관리 API:
   - `x-admin-secret` 헤더가 `process.env.ADMIN_SECRET`과 일치할 때만 pending 목록 조회 / 승인(`approved`) / 삭제 가능.

## [5. 공통 보안 & 품질 조건]

- `select` 시 `delete_pin_hash` 컬럼은 절대 응답에 포함하지 말 것.
- `app/`, `components/`, `lib/` 구조 깔끔하게 분리 (재사용 아르누보 SVG 장식 컴포넌트 `components/NouveauOrnaments.tsx` 분리).
- 반응형 모바일 우선 + 데스크톱에서도 여백과 균형이 살아 있는 매거진 그리드.
- 작업 완료 후 `npm run build` 실행해서 타입/빌드 에러 0개까지 확인.

---

# 2단계 요구사항 원문 (이름 변경 + 이미지 첨부 + 관리자 페이지)

## 1) Supabase SQL Editor 추가 실행

```sql
ALTER TABLE posts ADD COLUMN IF NOT EXISTS image_urls TEXT[] DEFAULT '{}';

-- Storage 버킷 생성 (또는 Dashboard → Storage에서 public 버킷 'post-images' 직접 생성)
INSERT INTO storage.buckets (id, name, public)
VALUES ('post-images', 'post-images', true)
ON CONFLICT (id) DO NOTHING;
```

## 2) 프롬프트

기존 프로젝트(화이트 고딕 × 아르누보 디자인 톤 그대로 유지)에 아래 4가지를 업그레이드한다.

### [1. 사이트 이름·브랜딩 전면 교체]

- 한글 사이트명: `마법학교의 그리모어`
- 영문 부제: `SCHOLA MAGICA`
- 한 줄 소개: `배움과 기록, 직관과 실험의 문장들을 모으는 공개 아카이브`
- `components/SiteHeader.tsx`, `app/layout.tsx` metadata(`title`, `description`, `openGraph`)까지 모두 교체.
- `next.config.*`에 Supabase Storage 도메인 `images: { remotePatterns }` 허용 추가(또는 `unoptimized: true` 없이 도메인 와일드카드 `**.supabase.co` 허용).

### [2. 글 이미지 첨부 (최대 3장, 선택)]

- `/api/upload` Route Handler 추가:
  - multipart/form-data로 이미지 수신 (image/jpeg, image/png, image/webp만 허용, 파일당 5MB 이하)
  - 서버 전용 `supabase-admin` 클라이언트로 `post-images` 버킷에 업로드(파일명 UUID.확장자)
  - 공개 URL 반환
- `/write`:
  - 이미지 최대 3장 선택·미리보기·삭제 버튼 추가
  - 글 저장 시 업로드된 URL 배열을 `POST /api/posts`의 `image_urls`로 함께 저장
- `/posts/[id]`:
  - 첨부 이미지를 아치형/얇은 `#D5D0C6` 실선 프레임으로 깔끔하게 표시 (클릭 시 확대 라이트박스 모달)
- `/`:
  - 이미지가 있는 글 카드에만 얇은 테두리의 대표 썸네일 1장 깔끔하게 노출 (유아틱 둥근 모서리 금지, rounded-none/2px)

### [3. `/admin` 관리자 승인·삭제 페이지]

- 기존 화이트 고딕 × 아르누보 디자인 유지, 상단에 간단한 ADMIN_SECRET 입력 폼 (성공 시 `sessionStorage`에만 보관, `x-admin-secret` 헤더로 `/api/admin` 호출)
- 탭 2개: `승인 대기 (pending)` / `공개 중 (approved)`
- 각 글 행에 제목, 작성자, 카테고리, 날짜, 미리보기 링크, `승인` / `숨김` / `삭제` 버튼 (삭제는 자체 확인 모달 사용, alert/confirm 금지)
- `/api/admin`에 PATCH(status 전환: pending ↔ approved)와 DELETE(글+Storage 이미지 정리) 추가

### [4. 공유·완성도]

- `app/posts/[id]/page.tsx`에 동적 `generateMetadata` 추가 (글 제목·요약·첫 이미지로 카카오톡/틱톡/X 링크 미리보기 생성)
- 작업 완료 후 `npm run build` 실행해 타입·빌드 에러 0개 확인.

---

# 3단계 요구사항 원문 (사전 승인제 전환)

## 1) Supabase SQL Editor 실행

```sql
-- 기본 상태를 승인 대기(pending)로 변경
ALTER TABLE posts ALTER COLUMN status SET DEFAULT 'pending';

-- 공개 anon 키로 status='approved'를 직접 넣는 우회 차단
DROP POLICY IF EXISTS "Anyone can insert posts" ON posts;
CREATE POLICY "Anyone can insert pending posts"
  ON posts FOR INSERT WITH CHECK (status = 'pending');
```

## 2) 프롬프트

`마법학교의 그리모어`를 완전한 **사전 승인제(moderation-first)**로 전환한다.
화이트 고딕 × 아르누보 디자인 톤과 `supabase/schema.sql`도 같이 최신화한다.

### [1. 서버 저장 로직 (`POST /api/posts`)]

- 요청 바디에 `status`가 무엇이 들어오든 무시하고 서버에서 무조건 `status: 'pending'`으로 저장.
- 응답은 `{ id, status: 'pending' }` 반환.
- 기존 `GET /api/posts`와 `/posts/[id]`는 반드시 `status = 'approved'`인 글만 조회되도록 재확인 (pending 글은 URL을 알아도 외부에 절대 노출되지 않고 `notFound()` 처리).

### [2. `/write` 작성 완료 흐름]

- 작성 폼 하단 안내 문구 추가:
  "보내신 글은 운영자 확인을 거쳐 공개됩니다. 개인 의료·법률 조언, 광고, 타인 비방 글은 게시되지 않습니다."
- 제출 성공 시 `/posts/[id]`로 이동하지 말고(비공개라 404 방지),
  아르누보 아치 프레임의 **접수 완료 화면**으로 전환:
  - 제목: `기록이 서가에 접수되었습니다`
  - 설명: `운영자 검수 후 공개 목록에 올라갑니다. 수정·삭제가 필요할 때는 작성 시 입력한 4자리 PIN을 보관해 주세요.`
  - 버튼: `목록으로 돌아가기` / `다른 글 남기기`

### [3. `/admin` 검수 편의 강화]

- 로그인 직후 기본 탭을 `승인 대기 (pending)`로 열고, 탭 옆에 대기 건수 표시 (예: `승인 대기 3`).
- pending 글은 `/posts/[id]`가 막혀 있으므로, `/admin` 안에서 **제목 클릭 시 아코디언/모달로 전체 본문과 첨부 이미지 3장까지 미리보기** 가능하게 구현.
- `승인(approved)` 클릭 시 즉시 목록에서 공개 중 탭으로 이동하고 건수 갱신.
- `/api/admin`의 GET/PATCH/DELETE 전부 `x-admin-secret` 검증 필수 유지.

### [4. 완료 확인]

- `supabase/schema.sql`의 기본값·RLS 정책도 동일하게 반영.
- `npm run build` 실행해 에러 0개 확인.

---

# 4단계 요구사항 원문 (작성자 글 관리 + PWA + 관리자 푸시 알림)

## 0) 함께 받은 수정 요청

다음을 고친다: "'수정·삭제가 필요할 때는 PIN을 보관해 주세요'라고 안내하지만 글 수정 기능은 아직 없습니다. 삭제 버튼도 공개된 글에만 있어서, 대기 중인 글은 작성자가 직접 지울 수 없습니다."

## 1) 터미널에서 먼저 실행 (패키지 설치 + VAPID 키 발급)

```
npm install web-push && npm install -D @types/web-push
npx web-push generate-vapid-keys
```

## 2) Supabase SQL Editor 실행

```sql
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint TEXT UNIQUE NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
-- RLS 정책 없음 = 브라우저/anon 접근 완전 차단 (서버 service_role만 접근)
```

## 3) 프롬프트

`마법학교의 그리모어`(화이트 고딕 × 아르누보 톤)에 **PWA 설치 + 관리자 전용 Web Push 알림**을 추가해 줘.

### [1. 환경변수 & `supabase/schema.sql`]

- `.env.local.example`에 추가:

```
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:admin@example.com
```

- `supabase/schema.sql`에 위 `push_subscriptions` 테이블 반영.

### [2. PWA 설정]

- `app/manifest.ts` 추가:
  - name: `마법학교의 그리모어`, short_name: `그리모어`
  - display: `standalone`, start_url: `/`
  - background_color: `#FAF9F6`, theme_color: `#FAF9F6`
  - icons: 192×192, 512×512 PNG (없으면 알라바스터 화이트 바탕 + 옵시디언 잉크 `#1C1B1A` 아치·세리프 `S` 모노그램으로 `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png` 생성 또는 스크립트로 렌더링. 유아틱 요소 금지)
- `public/sw.js` 추가:
  - `push` 이벤트: JSON payload(`title`, `body`, `url`) 받아 `self.registration.showNotification` 실행
  - `notificationclick` 이벤트: 알림 닫고 기존 열린 탭이 있으면 focus+navigate, 없으면 `clients.openWindow(url || '/admin')`
- `app/layout.tsx` metadata에 `appleWebApp` 설정과 `themeColor`(#FAF9F6) 추가.

### [3. 관리자 푸시 구독 API]

- `lib/push.ts` (서버 전용):
  - `web-push`에 VAPID 키 설정 (키가 없으면 조용히 skip해서 빌드/개발 에러 방지)
  - `sendAdminPendingNotification({ id, title, authorName, category })`:
    `push_subscriptions` 전체 조회 후 발송, 404/410 응답 구독은 자동 삭제
- `POST /api/admin/push/subscribe` & `DELETE /api/admin/push/subscribe`:
  - `x-admin-secret` 헤더 검증 필수
  - 구독 정보(`endpoint`, `keys.p256dh`, `keys.auth`) upsert/삭제
- `POST /api/posts`:
  - `pending` 글 저장 성공 직후 `try/catch`로 `sendAdminPendingNotification` 호출 (푸시 실패가 글 접수 실패로 이어지지 않게)

### [4. `/admin` 알림 토글 UI]

- 로그인된 `/admin` 상단에 얇은 고딕 버튼 `알림 켜기` / `알림 끄기` 추가 (일반 방문자 페이지에는 절대 노출 금지).
- 클릭 시 서비스워커 등록 → `Notification.requestPermission()` → `pushManager.subscribe` → `/api/admin/push/subscribe` 전송.
- 현재 기기 구독 상태(`켜짐`/`꺼짐`/미지원 안내) 표시 + `테스트 알림 보내기` 버튼(`POST /api/admin/push/test`) 추가.

### [5. 완료 확인]

- `npm run build` 실행해 에러 0개 확인해 줘.
