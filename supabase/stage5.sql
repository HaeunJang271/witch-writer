-- 5단계: 회원가입·로그인, 내 서재. 이미 운영 중인 DB에 실행하세요.
-- 여러 번 실행해도 안전합니다.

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
DROP POLICY IF EXISTS "Public can read profiles" ON profiles;
CREATE POLICY "Public can read profiles" ON profiles FOR SELECT USING (true);
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- 위 정책만으로는 누구나 자기 role을 'admin'으로 바꾸거나 서버 검증 없이 값을 넣을 수 있습니다.
-- 그래서 공개 역할에는 role을 뺀 컬럼의 SELECT만 주고, 쓰기는 서버(service_role)만 합니다.
REVOKE ALL ON profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, nickname, bio, sns_link, created_at) ON profiles TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON profiles TO service_role;

-- 2. posts에 작성자 ID 연결, 기존 PIN 필수 해제
-- author_id는 anon/authenticated에게 SELECT 권한을 주지 않습니다.
-- 필명을 바꿔 쓴 글들이 한 사람의 글로 묶여 보이는 것을 막기 위해서입니다.
ALTER TABLE posts ADD COLUMN IF NOT EXISTS author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE posts ALTER COLUMN delete_pin_hash DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_posts_author_id ON posts (author_id);

-- 3. 본인 글 조회(pending 포함)
DROP POLICY IF EXISTS "Authors can read own posts" ON posts;
CREATE POLICY "Authors can read own posts"
  ON posts FOR SELECT USING (auth.uid() = author_id);
