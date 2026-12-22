-- 4단계: 관리자 푸시 알림, 작성자 글 수정. 이미 운영 중인 DB에 실행하세요.
-- 여러 번 실행해도 안전합니다.

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint TEXT UNIQUE NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- RLS 정책 없음 = 브라우저/anon 접근 완전 차단 (서버 service_role만 접근)
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON push_subscriptions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON push_subscriptions TO service_role;

-- 작성자가 글을 고친 시각. 고친 적이 없으면 NULL.
-- 관리자가 보던 내용과 승인하는 내용이 같은지 확인하는 데 씁니다.
ALTER TABLE posts ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ;
