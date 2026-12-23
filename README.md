# witch-writer

마녀들의 글을 모으는 공개 아카이브, 마법학교의 그리모어.

## 시작하기

1. [Supabase](https://supabase.com)에서 프로젝트를 만들고, SQL Editor에서 `supabase/schema.sql`을 한 번 실행합니다. 예전 스키마를 이미 실행했다면 대신 `stage2.sql`, `stage3.sql`, `stage4.sql`, `stage5.sql`, `stage6.sql`, `stage7.sql`, `stage8.sql`을 순서대로 실행합니다 (여러 번 실행해도 안전합니다).
2. `.env.local.example`을 `.env.local`로 복사하고 값을 채웁니다.
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`: Supabase 프로젝트 설정의 API 항목
   - `ADMIN_SECRET`: 직접 정하는 긴 임의 문자열 (공백 없이 영문·숫자·기호)
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`: `npx web-push generate-vapid-keys`로 만든 푸시 알림 키 (비워 두면 알림만 꺼집니다)
   - `VAPID_SUBJECT`: `mailto:`로 시작하는 운영자 연락처. 푸시 서비스(Google, Apple 등)에 전달됩니다.
3. 실행합니다.

```
npm install
npm run dev
```

`SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_SECRET`, `VAPID_PRIVATE_KEY`는 공개 저장소나 브라우저에 노출하지 마세요.

## 로그인 설정

Supabase 대시보드의 Authentication에서 설정합니다.

- **URL Configuration**: Site URL에 배포 주소를 넣고, Redirect URLs에 `https://배포주소/auth/callback`과 `http://localhost:3000/auth/callback`을 추가합니다.
- **이메일 인증**: 켜 두면 확인 링크를 눌러야 로그인할 수 있습니다. Supabase 기본 메일은 시험용이라 받는 사람과 발송 횟수가 제한됩니다. 실제로 운영하려면 SMTP를 연결합니다.
- **비밀번호 재설정**: 위 설정만으로 동작하지만, 기본 메일의 링크는 재설정을 요청한 브라우저에서만 열립니다. iPhone 홈 화면 앱이나 다른 기기에서도 열리게 하려면 Email Templates의 Reset Password에서 링크를 아래처럼 바꿉니다. Site URL 끝에는 `/`를 붙이지 않습니다.

```html
<a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery">새 비밀번호 정하기</a>
```

## 글 관리

새 글은 올리는 즉시 공개됩니다. `/admin`에서 `ADMIN_SECRET` 값으로 들어가 글을 숨기거나 다시 공개하거나 삭제합니다. 메뉴에는 링크가 없으니 주소를 직접 입력합니다.

글을 쓰려면 가입해야 합니다. 작성자는 `내 서재`(`/mypage`)에서 자기 글을 고치거나 지웁니다. 고친 내용은 바로 반영됩니다. 운영자가 숨긴 글은 고쳐도 숨겨진 채로 남습니다.

댓글도 로그인해야 쓸 수 있고 바로 공개됩니다. 글과 댓글에는 프로필 닉네임이 나오고, 그 글을 쓴 사람의 댓글에는 `글쓴이` 표시가 붙습니다. 작성자는 글 화면에서 자기 댓글을 지우고, 운영자는 `/admin`의 댓글 탭에서 지웁니다.

### 게시판

`/admin`의 `게시판` 탭에서 게시판을 추가하고, 이름과 순서를 바꾸고, 삭제합니다. `세부 추가`를 누르면 그 게시판 안에 세부 게시판이 생깁니다 (한 단계까지). 이름을 바꾸면 이미 쓴 글에도 적용됩니다. 글이 있는 게시판을 지울 때는 글을 옮길 게시판을 고릅니다. 세부 게시판이 있는 게시판은 세부 게시판을 먼저 지워야 합니다.

상위 게시판을 열면 세부 게시판의 글도 함께 나옵니다.

### 글 고정

`/admin`의 `공개 중` 목록에서 `고정`을 누르면 그 글이 있는 게시판의 맨 위에 나옵니다. 게시판마다 3개까지이고, 세부 게시판은 따로 셉니다. 전체 목록, 검색 결과, 상위 게시판에서는 맨 위로 올라가지 않습니다. 글을 숨기거나 다른 게시판으로 옮기면 고정이 풀립니다.

### 회원 차단

`/admin`의 글이나 댓글 옆 `차단`을 누르면 그 회원은 글과 댓글을 쓰거나 고칠 수 없고, 이미지와 프로필도 바꿀 수 없습니다. 이미 올린 글과 댓글은 그대로 남으니 필요하면 따로 숨기거나 삭제합니다. 차단된 회원도 로그인해서 자기 글과 댓글을 지울 수는 있습니다. `차단` 탭에서 목록을 보고 해제합니다. 계정 단위라서 다른 이메일로 새로 가입하는 것까지 막지는 못합니다.

### 새 글 알림

`/admin`에 들어가 `알림 켜기`를 누른 기기로 새 글 알림이 갑니다. 기기마다 따로 켭니다. 배포 주소는 https여야 합니다. iPhone과 iPad는 Safari로 `/admin`을 열고 공유 메뉴에서 홈 화면에 추가한 뒤, 그 앱에서 켭니다.

### 관리 API

모든 요청에 `x-admin-secret` 헤더가 필요합니다.

| 요청 | 동작 |
| --- | --- |
| `GET /api/admin?status=pending` | 목록(`pending`은 숨긴 글, `approved`는 공개 중)과 숨긴 글 수 |
| `PATCH /api/admin` `{ "id": "...", "status": "approved" }` | 공개 (`pending`이면 숨김) |
| `POST /api/admin/push/subscribe` | 기기의 푸시 구독 저장 (`DELETE`는 해제) |
| `POST /api/admin/push/test` `{ "endpoint": "..." }` | 그 기기에 테스트 알림 |
| `DELETE /api/admin` `{ "id": "..." }` | 글과 첨부 이미지, 댓글 삭제 |
| `GET /api/admin/comments` | 최근 댓글 |
| `DELETE /api/admin/comments` `{ "id": "..." }` | 댓글 삭제 |
| `PATCH /api/admin/pins` `{ "id": "...", "pinned": true }` | 글 고정 (`false`면 해제) |
| `GET /api/admin/boards` | 게시판 목록과 글 수 |
| `POST /api/admin/boards` `{ "label": "...", "parent_id": "..." }` | 게시판 추가 (`parent_id`를 빼면 상위 게시판) |
| `PATCH /api/admin/boards` `{ "id": "...", "label": "..." }` | 이름 변경 (`"move": "up"` 또는 `"down"`이면 순서 변경) |
| `DELETE /api/admin/boards` `{ "id": "...", "move_to": "..." }` | 게시판 삭제. 글은 `move_to` 게시판으로 옮김 |
| `GET /api/admin/users` | 차단한 회원 목록 |
| `PATCH /api/admin/users` `{ "id": "...", "blocked": true }` | 회원 차단 (`false`면 해제) |
