@AGENTS.md

# 마법학교의 그리모어 (Witch_Writer)

마녀들의 글을 모으는 공개 아카이브 웹앱. Next.js 16 (App Router, TypeScript, Tailwind CSS 4) + Supabase.

이 문서의 앞부분은 작업 메모, 뒷부분은 사용자가 준 단계별 요구사항 원문이다. 단계끼리 다르면 뒤 단계가 우선한다 (사이트 이름은 2단계, 글 공개 방식과 `/write` 안내 문구는 3단계에서, 글쓰기·수정·삭제 권한은 5단계에서 PIN 대신 로그인으로 바뀌었다. 사전 승인제는 7단계에서 없앴다). 둘이 어긋나면 요구사항 원문을 우선하고, 일부러 다르게 한 곳은 "원문에 더한 결정"에 적는다.

## 명령

- `npm run dev`: 개발 서버
- `npm run lint`: ESLint
- `npm run build`: 타입 검사와 프로덕션 빌드. 작업을 마칠 때마다 에러 0개를 확인한다.

## 구조

- `components/SiteHeader.tsx`: 사이트 이름·영문 부제·소개 문구 상수 `SITE`
- `components/NouveauOrnaments.tsx`: 모든 SVG 장식 (초승달, 덩굴, 카드 아치, 제목 아치, 마름모 구분선)
- `lib/constants.ts`: 기본 게시판, 글자 수 제한, 페이지 크기
- `lib/validation.ts`: 작성 폼과 API가 함께 쓰는 검증
- `lib/posts.ts`: 공개 글 조회. 응답에 내보내도 되는 컬럼 목록 `PUBLIC_COLUMNS`
- `lib/images.ts` / `lib/prepare-image.ts` / `lib/image-cleanup.ts`: 이미지 규칙 / 브라우저에서 줄이기 / Storage 정리
- `lib/comments.ts`, `components/Comment*.tsx`, `app/api/posts/[id]/comments`, `app/api/comments/[id]`: 댓글. 관리자용은 `components/AdminComments.tsx`, `app/api/admin/comments`
- `lib/blocks.ts`, `components/AdminBlocks.tsx`, `components/BlockedNotice.tsx`, `app/api/admin/users`: 회원 차단
- `lib/boards.ts`, `components/AdminBoardList.tsx`, `app/api/admin/boards`: 게시판. `app/api/admin/pins`: 글 고정
- `components/PostArticle.tsx`: 공개 상세 페이지의 글 화면
- `proxy.ts`: 세션 쿠키 갱신, 비로그인 접근을 `/login`으로 보내기
- `lib/supabase-server.ts`: 요청한 사람의 세션 클라이언트와 `getUser()`. `lib/supabase-browser.ts`: 로그인·가입·로그아웃 전용
- `lib/profile.ts`: 프로필 읽기(없으면 생성). `lib/own-posts.ts`: 내 글 조회, 수정·삭제 API의 권한 확인
- `components/MobileMenu.tsx`, `components/CategoryStrip.tsx`: 모바일 메뉴 서랍 / 옆으로 미는 카테고리 줄
- `app/forgot-password`, `app/reset-password`: 재설정 메일 요청 / 새 비밀번호 입력
- `components/FormField.tsx`: 모든 입력 폼이 쓰는 이름표·오류 문구
- `app/login`, `app/signup`, `app/auth/callback`, `app/mypage`, `app/posts/[id]/edit`
- `lib/push.ts`, `app/api/admin/push`, `components/PushToggle.tsx`, `public/sw.js`: 관리자 푸시 알림
- `lib/admin-auth.ts`: `x-admin-secret` 검증. 관리 API는 모두 이것을 쓴다.
- `app/manifest.ts`, `public/admin.webmanifest`, `public/icon-*.png`: PWA 설정과 아이콘
- `components/Modal.tsx`: 모든 모달의 바탕
- `lib/admin-client.ts`, `components/Admin*.tsx`: `/admin` 화면
- `supabase/schema.sql`: 새 프로젝트용 전체 스키마. `stage2.sql`~`stage8.sql`: 이미 운영 중인 DB용 변경분. DB를 바꿀 때는 `stage9.sql`처럼 새 파일을 더하고 `schema.sql`에도 반영한다.
- `lib/secrets.ts`: 비밀값 비교
- `lib/supabase.ts` (anon) / `lib/supabase-admin.ts` (service_role, 서버 전용. `getUser()`로 확인한 사용자 id로만 내 글을 조회한다)

## 원문에 더한 결정

- **DB 권한**: 원문의 RLS 정책만으로는 공개 anon 키로 `delete_pin_hash`를 읽고 서버 검증 없이 글을 넣을 수 있다. 정책은 원문대로 두되 `schema.sql`에서 anon/authenticated 권한을 안전한 컬럼의 SELECT로 좁혔다. 쓰기는 service_role만 한다. `posts`에 공개 컬럼을 추가하면 `schema.sql`의 GRANT와 `PUBLIC_COLUMNS`에도 추가한다.
- **공감 수**: 동시 요청에도 맞도록 DB 함수 `increment_post_likes`로 올린다.
- **횟수 제한**: `lib/rate-limit.ts`는 프로세스 메모리 기준이다. 서버리스에서는 인스턴스마다 따로 센다.
- **바로 공개 (7단계)**: `POST /api/posts`가 항상 `approved`로 저장한다. `pending`은 이제 "운영자가 숨김"이라는 뜻이다. DB의 기본값과 정책은 그대로 두었다. 공개 조회(`lib/posts.ts`)는 모두 `approved`만 읽고 RLS도 같은 조건으로 막는다. `GET /api/posts`는 없다. 목록은 서버 컴포넌트가 직접 조회한다.
- **image_urls 권한**: 2단계 원문 SQL에는 없지만 `GRANT SELECT (image_urls)`가 있어야 anon이 목록을 읽는다. `stage2.sql`에 넣었다.
- **이미지 위치 정보**: 익명 글이라 EXIF GPS가 새지 않도록 브라우저에서 JPEG로 다시 그려(긴 변 2000px) 올린다. API를 직접 호출한 업로드에는 적용되지 않는다.
- **이미지 주소 검증**: `image_urls`는 우리 버킷의 URL만 받는다. 글을 지울 때 다른 글이 쓰는 이미지는 남긴다.
- **숨긴 글 미리보기**: 공개 주소에서는 보이지 않으므로 `/admin` 목록에서 제목을 눌러 펼쳐 본다.
- **올린 뒤 이동**: 접수 완료 화면을 없애고 올린 글로 바로 이동한다.
- **하단 안내 문구**: 바로 공개되고 문제 있는 글은 숨기거나 삭제할 수 있다고 알린다.
- **PIN 제거**: 5단계 시점에 글이 하나도 없어 PIN 방식(`/manage`, PIN 검증)을 모두 없앴다. `delete_pin_hash` 컬럼만 비워 둔 채 남아 있다.
- **`proxy.ts`**: 원문의 `middleware.ts`는 Next 16에서 폐기 예정이라 새 이름을 썼다. 화면 이동용 확인일 뿐이고, 권한은 페이지와 API가 `getUser()`로 다시 확인한다.
- **프로필 권한**: 원문의 정책만으로는 회원이 자기 `role`을 `admin`으로 바꿀 수 있다. 정책은 두되 anon/authenticated에는 `role`을 뺀 SELECT만 주고 쓰기는 서버만 한다. `role`은 아직 어디에도 쓰지 않는다. `/admin`은 계속 `ADMIN_SECRET`으로 연다.
- **`author_id` 비공개**: 계정 id는 화면에 필요 없으므로 공개 역할에 SELECT 권한을 주지 않았고 `PUBLIC_COLUMNS`에도 없다.
- **작성자 이름과 링크**: 글과 댓글의 이름은 항상 프로필 닉네임이다(글마다 다른 이름은 쓸 수 없다). `author_name`에 복사해 두고, 닉네임을 바꾸면 `PATCH /api/profile`이 이미 쓴 글과 댓글도 함께 고친다. 링크는 프로필 값이 미리 채워지고 글마다 바꿀 수 있다.
- **프로필 생성 시점**: 이메일 인증을 켜면 가입 직후에는 세션이 없다. 값을 user_metadata에 두었다가 확인 링크나 첫 이용 때 다시 검증해서 만든다.
- **로그인·로그아웃·수정 저장 뒤 새로 불러오기**: 보존된 화면에 다른 상태의 내용이 남지 않게 `location.assign`을 쓴다.
- **이미지 업로드**: `/api/upload`도 로그인해야 쓸 수 있다.
- **수정과 공개 상태**: `PATCH /api/posts/[id]`는 `status`를 건드리지 않는다. 운영자가 숨긴 글을 작성자가 고쳐서 다시 공개하는 것을 막는다.
- **보던 내용만 공개**: 숨긴 글을 관리자가 읽는 사이 작성자가 고치면, 공개 요청의 `edited_at`이 달라져 409로 멈춘다.
- **알림 발송 시점**: `after()`로 응답을 보낸 뒤 발송한다. 공개 중인 글을 작성자가 고쳤을 때도 알린다.
- **테스트 알림**: 누른 기기에만 보낸다.
- **관리자용 매니페스트**: iPhone 홈 화면 앱에는 주소창이 없어 `/`에서 시작하면 `/admin`에 갈 수 없다. 그래서 `/admin`에만 `public/admin.webmanifest`(시작 주소 `/admin`)를 연결했다.
- **알림을 눌렀을 때**: 열린 `/admin` 탭을 먼저 쓴다. `/write`, `/mypage`, 글 수정 탭은 쓰던 글이 사라지므로 옮기지 않고 새 창을 연다.
- **htmlLimitedBots**: Next 기본 목록을 대체하는 값이라 기본 목록 전체에 카카오톡·틱톡 봇을 더했다. Next를 올릴 때 기본 목록이 바뀌었는지 확인한다.
- **재설정 링크 구별**: 가입 확인과 같은 `/auth/callback`으로 돌아온다. 요청할 때 브라우저에 남긴 표시(`redirectType`)로 구별하므로 Supabase의 Redirect URLs에 더 넣을 주소가 없다.
- **`token_hash` 링크**: 기본 메일의 링크는 요청한 브라우저에서만 열린다. iPhone 홈 화면 앱에서 요청하면 링크가 Safari에서 열려 실패하므로, 메일 양식을 바꾸면(README) 어디서나 열리도록 콜백이 `token_hash`도 받는다.
- **가입 여부 비공개**: 재설정 메일을 요청하면 가입한 주소인지와 관계없이 같은 안내를 보여 준다.
- **모바일 첫 화면의 이름**: 메뉴 바에는 `그리모어`만 있어서 첫 화면 소개 위에 전체 이름을 보여 준다.
- **첫 화면의 글 남기기 버튼**: 사용자 요청으로 소개 문구 아래 버튼을 없앴다. 글쓰기는 헤더와 모바일 메뉴의 링크로 들어간다.
- **넓은 화면의 본문 글자**: `text-[15px] leading-8`은 모바일에만 쓰고 `sm`부터는 기존 17px을 유지한다.
- **댓글**: 로그인한 회원만 쓰고 바로 공개된다. 이름은 닉네임이고, 그 글을 쓴 사람의 댓글에는 "글쓴이" 표시를 붙인다. `author_id`는 내보내지 않는다. `comments`는 공개 역할의 권한이 전혀 없고 서버만 읽고 쓴다. 불러오지 못해도 글은 보인다.
- **회원 차단**: 운영자가 `/admin`에서 한다. `profiles.blocked_at`에 시각을 적고, 회원이 쓰는 API(글·댓글·이미지·프로필 수정)가 `refuseBlocked()`로 막는다. 새 쓰기 API를 만들면 여기에도 넣는다. 로그인과 자기 글·댓글 삭제는 막지 않고, 이미 올린 글도 자동으로 숨기지 않는다. 컬럼이 없는 DB(`stage7.sql` 실행 전)에서는 아무도 차단되지 않은 것으로 본다. `author_id`는 관리 API에서만 내보낸다.
- **게시판**: `boards` 테이블에 있고 운영자가 `/admin`에서 고친다. `posts.category`는 게시판 이름을 그대로 담고 `boards.label`을 참조한다. 이름을 바꾸면 외래 키가 글도 함께 고친다. `slug`는 주소용이라 바뀌지 않는다. 세부 게시판은 한 단계까지이고 "자유"만이 아니라 모든 게시판에 넣을 수 있다. 상위 게시판에는 세부 게시판 글도 나온다. `boards`가 없는 DB(`stage8.sql` 실행 전)에서는 `DEFAULT_BOARDS`를 쓰고 고정은 없다.
- **글 고정**: `posts.pinned_at`. 게시판(세부 게시판은 따로)마다 3개까지이고 DB 함수 `pin_post`가 센다. 그 게시판을 볼 때만 맨 위에 나온다. 숨기거나 다른 게시판으로 옮기면 트리거가 푼다.
- **태그 검색**: 제목·본문은 부분 일치, 태그는 정확히 일치.

## 주의

- `NEXT_PUBLIC_*` 값은 빌드할 때 코드에 박힌다. 바꾸면 다시 빌드한다.
- Cache Components가 켜져 있다. 요청마다 달라지는 데이터는 `<Suspense>` 안에서 읽는다. 페이지를 떠나도 컴포넌트 상태가 남을 수 있으니 폼과 모달은 직접 비우고 닫는다.
- 숨긴 글의 이미지는 public 버킷에 있어서 주소를 아는 사람은 계속 볼 수 있다. 완전히 내리려면 삭제한다.
- 이미지를 올린 뒤 글 저장에 실패하고 떠나면 쓰이지 않는 파일이 버킷에 남는다.
- 없는 글의 상세 페이지는 스트리밍 때문에 안내 화면은 나오지만 HTTP 상태는 200이다.
- 서버 컴포넌트에서 Supabase Auth를 쓰기 전에 `await connection()`이 필요하다(`getServerSupabase`에 있다). 없으면 미리 렌더링이 실패한다.
- 한 번 그리는 동안 같은 GET 조회는 첫 결과를 다시 쓴다. 쓰고 나서 다시 읽을 때는 `abortSignal`을 붙인다.
- 화면이 숨겨진 채 남으므로 입력칸 id가 겹칠 수 있다. 새 폼은 `FormField`와 `useId()`를 쓴다.
- 회원 탈퇴 화면은 아직 없다.
- VAPID 키를 바꾸면 기존 구독은 못 쓴다. 다시 빌드하고 기기마다 알림을 다시 켠다.
- `ADMIN_SECRET`을 바꿔도 이미 알림을 켠 기기는 계속 알림을 받는다. 끊으려면 `push_subscriptions`의 행을 지운다.
- 모바일과 데스크톱 헤더는 `md`(768px)에서 갈린다. 메뉴 항목을 바꾸면 `SiteHeader.tsx`의 두 곳을 함께 고친다.
- 모달은 body의 safe-area 여백을 물려받지 않는다. 화면을 꽉 채우는 모달에는 `env(safe-area-inset-*)`를 직접 준다.
- 누르는 요소는 높이 44px 이상, 입력칸 글자는 16px 이상을 지킨다. 문장 안의 링크는 `link-inline`을 쓴다.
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

---

# 5단계 요구사항 원문 (회원가입·로그인 + 내 서재)

## 1) 터미널 패키지 설치

```
npm install @supabase/ssr
```

## 2) Supabase SQL Editor 실행

```sql
-- 1. 프로필 테이블
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nickname TEXT NOT NULL,
  bio TEXT,
  sns_link TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can read profiles" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- 2. posts 테이블에 작성자 ID 연결 & 기존 PIN 필수 해제
ALTER TABLE posts ADD COLUMN IF NOT EXISTS author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE posts ALTER COLUMN delete_pin_hash DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_posts_author_id ON posts (author_id);

-- 3. 본인 글 조회(pending 포함)·삭제 RLS 보조
DROP POLICY IF EXISTS "Authors can read own posts" ON posts;
CREATE POLICY "Authors can read own posts"
  ON posts FOR SELECT USING (auth.uid() = author_id);
```

## 3) 프롬프트

`마법학교의 그리모어`(화이트 고딕 × 아르누보 디자인, 사전 승인제, PWA+관리자 웹 푸시 유지)에
**Supabase Auth(`@supabase/ssr`) 기반 회원가입·로그인·내 서재(`/mypage`)**를 추가해 줘.

### [1. 인증 유틸 (`lib/supabase-server.ts`, `lib/supabase-browser.ts`, `middleware.ts`)]

- `@supabase/ssr`의 `createBrowserClient`, `createServerClient`로 쿠키 기반 세션 동기화.
- `middleware.ts`: 세션 쿠키 갱신 + `/write`, `/mypage`, `/posts/[id]/edit` 비로그인 접근 시 `/login?next=...`로 리다이렉트.
- 기존 `lib/supabase-admin.ts`는 그대로 유지.

### [2. 로그인 · 회원가입 페이지]

- `/login`: 이메일·비밀번호 로그인, 실패 시 인라인 에러 메시지(alert 금지), 성공 시 `next` 파라미터 또는 `/`로 이동.
- `/signup`: 이메일·비밀번호·닉네임(필수)·SNS 링크(선택) 입력 → `supabase.auth.signUp` 후 `profiles` 행 생성(`role: 'user'`).
  Supabase 이메일 인증이 켜져 있는 경우를 고려해 "메일함의 확인 링크를 눌러 주세요" 안내 상태도 분기 처리.
- `/auth/callback` Route Handler: 이메일 확인 링크 클릭 시 세션 교환 후 `/`로 리다이렉트.
- 디자인: 화이트 알라바스터 배경, 1px 얇은 아치형 프레임, 옵시디언 잉크 사각 버튼, 유아틱/이모지 금지.

### [3. 헤더 & 글쓰기/수정/삭제 개편]

- `components/SiteHeader.tsx`:
  - 비로그인: `로그인` / `회원가입`
  - 로그인: `내 서재` / `로그아웃` (`글 남기기` 버튼은 유지)
- `/write` & `POST /api/posts`:
  - 서버에서 `supabase.auth.getUser()`로 로그인 검증 (비로그인 401).
  - `author_id = user.id`, `author_name`은 `profiles.nickname`, `author_link`는 `profiles.sns_link` 기본값 사용.
  - 이제 로그인 기반이므로 4자리 삭제 PIN 입력 칸 제거.
  - 기존 **사전 승인제(`status: 'pending'`) + 관리자 웹 푸시 발송 로직은 그대로 유지.**
- `/posts/[id]`:
  - 본인 글(`user.id === post.author_id`)일 때만 `수정`·`삭제` 버튼 표시.
  - `DELETE /api/posts/[id]`는 로그인 유저의 `user.id === post.author_id`를 서버에서 검증해 삭제 (PIN 검증은 기존 익명 레거시 글일 때만 fallback으로 남겨두거나 제거).
- `/posts/[id]/edit`:
  - 본인 글만 수정 가능. 수정 저장 시 `PATCH /api/posts/[id]`에서 제목/본문/카테고리/태그/이미지 갱신.

### [4. `/mypage` 내 서재]

- 프로필 수정(닉네임, 한 줄 소개, SNS 링크)
- 내가 쓴 글 목록(최신순): **`승인 대기` / `공개 중` 상태 배지** + 제목 클릭 시 미리보기/상세 + 수정·삭제 버튼.

### [5. 완료 확인]

- 기존 `/admin`(`x-admin-secret`)과 PWA·푸시 기능이 깨지지 않았는지 확인.
- `supabase/schema.sql` 최신화 후 `npm run build` 실행해 타입/빌드 에러 0개 확인해 줘.

---

# 6단계 요구사항 원문 (모바일 & PWA 최적화 + 비밀번호 재설정)

함께 받은 요청: "비밀번호 재설정 기능 만들어줘"

`마법학교의 그리모어`(화이트 고딕 × 아르누보 톤)의 모든 페이지를
**모바일(360px~430px) 및 PWA standalone 모드 기준으로 전면 반응형 다듬기** 해 줘.
기존 기능(사전 승인제·인증·이미지 업로드·관리자 웹 푸시)은 절대 건드리지 마.

### [1. 뷰포트 & Safe Area (노치·하단 홈바 대응)]

- `app/layout.tsx` `viewport` export에 `width: 'device-width'`, `initialScale: 1`, `viewportFit: 'cover'` 추가.
- `globals.css`에 `env(safe-area-inset-top)`, `env(safe-area-inset-bottom)` 여백 적용.
- 전체 화면/모달 높이는 `vh` 대신 `dvh` (`min-h-[100dvh]`, `max-h-[85dvh]`) 사용.
- 가로 스크롤 완전 차단(`html, body { overflow-x: clip; }`).

### [2. 모바일 헤더 & 내비게이션 (`components/SiteHeader.tsx`)]

- 360px~390px 화면에서도 제목·버튼이 2줄로 깨지거나 넘치지 않게 정리.
- 데스크톱: 기존 대칭형 아르누보 헤더 유지.
- 모바일: 상단에 얇은 메뉴 바(좌: 로고/짧은 제목 `그리모어`, 우: 햄버거 아이콘 버튼) 또는 컴팩트 2단 레이아웃 → 햄버거 클릭 시 슬라이드 드로어/드롭다운으로 `글 남기기`, `내 서재`, `로그인/회원가입`, `로그아웃` 깔끔하게 노출 (유아틱/이모지 금지, 얇은 실선 프레임).

### [3. 터치감 & iOS 자동 확대 방지]

- 모든 `input`, `textarea`, `select`는 모바일에서 최소 **`text-base` (16px)** 이상 유지해 iOS Safari 입력 시 강제 확대 방지.
- 버튼·카테고리 탭·공감·메뉴 아이콘 등 모든 터치 요소 최소 높이 **`44px` (`min-h-11`)** 확보.
- 모바일에서 `카테고리 필터`는 3줄로 쌓이지 않고 **가로 스와이프 한 줄 스트립**(`flex overflow-x-auto whitespace-nowrap`, 스크롤바 숨김)으로 배치.

### [4. 페이지별 모바일 레이아웃 점검]

- `/` 메인 피드:
  - 1열(`grid-cols-1`) / 태블릿 2열(`sm:grid-cols-2`) / 데스크톱 3열(`lg:grid-cols-3`)
  - 카드 여백은 모바일 `p-4`, 데스크톱 `p-6`, 긴 제목/태그는 `break-words` 처리.
  - 아르누보 SVG 장식(아치·덩굴)은 `w-full max-w-...`로 축소돼 텍스트와 겹치거나 삐져나오지 않게 조정.
- `/write`, `/posts/[id]/edit`, `/login`, `/signup`:
  - 폼 좌우 패딩 `px-4`, 이미지 3장 미리보기 썸네일은 모바일 `grid-cols-3 gap-2`.
  - 제출 버튼은 모바일에서 풀와이드(`w-full sm:w-auto`).
- `/posts/[id]` 글 상세:
  - 드롭캡 크기 모바일 비례 축소(`text-4xl sm:text-5xl`), 본문 `text-[15px] leading-8`로 읽기 편하게.
  - 긴 URL·영문 단어가 화면을 뚫고 나가지 않게 `break-words [overflow-wrap:anywhere]`.
  - 이미지 라이트박스 모달은 모바일에서 화면 안에 딱 맞게(`max-h-[80dvh] object-contain`) + 탭하면 닫기.
- `/mypage`, `/admin`:
  - 가로로 넘치는 `<table>`이 있다면 모바일(`md:hidden`)에서는 **세로 카드 리스트**로 전환해 한눈에 제목·상태 배지·`승인`/`숨김`/`삭제` 버튼이 눌리게 배치.

### [5. 완료 확인]

- `npm run build` 실행해 타입·빌드 에러 0개 확인하고, 수정한 핵심 파일 목록과 변경 요약 알려 줘.

---

# 7단계 요구사항 원문 (바로 공개)

"글 운영자 확인 거치지 않고 올라가게 해줘"

---

# 8단계 요구사항 원문 (댓글)

"댓글 기능도 만들어줘"

"보내신 글은 운영자 확인을 거쳐 공개됩니다. 이 언급 지워 그리고 글쓴이 표시 넣어줘"

"닉네임이 나와야지"

"아니 글도 닉네임이 나오고 댓글도 닉네임 + 글쓴이면 글쓴이 표시도"

---

# 9단계 요구사항 원문 (유저 차단)

"유저 차단 기능 만들어 줘 새 글 알림 기능은 유지하고"

---

# 10단계 요구사항 원문 (게시판 관리 + 글 고정)

"어드민만 게시판 종류 수정 기능 있었으면 좋겠고 자유 게시판 안에 세부 게시판들 넣을 수 있게. 어드민만 글 고정 기능(한 게시판당 최대 3개)"
