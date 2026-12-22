-- 7단계: 회원 차단. 이미 운영 중인 DB에 실행하세요.
-- 여러 번 실행해도 안전합니다.

-- 운영자가 차단한 시각. 차단하지 않았으면 NULL.
-- 공개 역할은 profiles의 정해진 컬럼만 읽을 수 있으므로 이 컬럼은 서버(service_role)만 봅니다.
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS blocked_at TIMESTAMPTZ;
