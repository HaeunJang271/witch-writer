# witch-writer

마녀들의 글을 모으는 공개 아카이브, 마법학교의 그리모어.

## 시작하기

1. [Supabase](https://supabase.com)에서 프로젝트를 만들고, SQL Editor에서 `supabase/schema.sql`을 한 번 실행합니다. 예전 스키마를 이미 실행했다면 대신 `stage2.sql`, `stage3.sql`, `stage4.sql`을 순서대로 실행합니다 (여러 번 실행해도 안전합니다).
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

## 글 관리

새 글은 모두 승인 대기로 접수되고, 운영자가 승인해야 공개됩니다. `/admin`에서 `ADMIN_SECRET` 값으로 들어가 글을 승인·숨김·삭제합니다. 메뉴에는 링크가 없으니 주소를 직접 입력합니다.

작성자는 접수 완료 화면에서 받은 관리 링크(`/manage/글id`)와 PIN으로 글을 고치거나 지웁니다. 고친 글은 다시 승인 대기로 돌아갑니다.

### 새 글 알림

`/admin`에 들어가 `알림 켜기`를 누른 기기로 새 글 알림이 갑니다. 기기마다 따로 켭니다. 배포 주소는 https여야 합니다. iPhone과 iPad는 Safari로 `/admin`을 열고 공유 메뉴에서 홈 화면에 추가한 뒤, 그 앱에서 켭니다.

### 관리 API

모든 요청에 `x-admin-secret` 헤더가 필요합니다.

| 요청 | 동작 |
| --- | --- |
| `GET /api/admin?status=pending` | 목록(`pending` 또는 `approved`)과 대기 건수 |
| `PATCH /api/admin` `{ "id": "...", "status": "approved" }` | 승인 (`pending`이면 숨김) |
| `POST /api/admin/push/subscribe` | 기기의 푸시 구독 저장 (`DELETE`는 해제) |
| `POST /api/admin/push/test` `{ "endpoint": "..." }` | 그 기기에 테스트 알림 |
| `DELETE /api/admin` `{ "id": "..." }` | 글과 첨부 이미지 삭제 |
