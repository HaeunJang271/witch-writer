-- 3단계: 사전 승인제. 이미 운영 중인 DB에 실행하세요. 여러 번 실행해도 안전합니다.
-- 이미 공개된 글의 상태는 바뀌지 않습니다.

-- 기본 상태를 승인 대기(pending)로 변경
ALTER TABLE posts ALTER COLUMN status SET DEFAULT 'pending';

-- 공개 anon 키로 status='approved'를 직접 넣는 우회 차단
DROP POLICY IF EXISTS "Anyone can insert posts" ON posts;
DROP POLICY IF EXISTS "Anyone can insert pending posts" ON posts;
CREATE POLICY "Anyone can insert pending posts"
  ON posts FOR INSERT WITH CHECK (status = 'pending');
