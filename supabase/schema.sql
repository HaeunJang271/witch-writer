-- 마법학교의 그리모어 전체 스키마 (stage8.sql까지 반영).
-- 새 프로젝트라면 Supabase 대시보드 > SQL Editor에서 이 파일만 한 번 실행하세요.
-- 이미 1단계 스키마를 쓰고 있다면 대신 stage2.sql부터 stage8.sql까지 순서대로 실행하세요.

-- 게시판. parent_id가 있으면 그 게시판 안의 세부 게시판이다.
-- slug는 주소(?category=)에 쓰고 바뀌지 않는다. label은 화면에 보이는 이름이다.
CREATE TABLE boards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  label TEXT UNIQUE NOT NULL,
  parent_id UUID REFERENCES boards(id) ON DELETE RESTRICT CHECK (parent_id <> id),
  position INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO boards (slug, label, position) VALUES
  ('diary', '일기·에세이', 1),
  ('tarot', '타로·룬', 2),
  ('herb', '허브·원석', 3),
  ('ritual', '리추얼', 4),
  ('spell', '스펠·시질', 5),
  ('dream', '꿈·직관', 6),
  ('archive', '자료·번역', 7),
  ('free', '자유', 8);

ALTER TABLE boards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read boards" ON boards FOR SELECT USING (true);
REVOKE ALL ON boards FROM PUBLIC, anon, authenticated;
GRANT SELECT ON boards TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON boards TO service_role;

CREATE TABLE posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  author_name TEXT NOT NULL DEFAULT '익명의 마녀',
  author_link TEXT,
  -- 게시판 이름을 바꾸면 함께 바뀌고, 글이 있는 게시판은 그냥 지워지지 않는다.
  category TEXT NOT NULL REFERENCES boards(label) ON UPDATE CASCADE ON DELETE RESTRICT,
  tags TEXT[] DEFAULT '{}',
  delete_pin_hash TEXT, -- 1~4단계의 PIN 방식에서 쓰던 컬럼. 지금은 쓰지 않는다.
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved')),
  image_urls TEXT[] DEFAULT '{}',
  likes INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- 작성자가 글을 고친 시각. 고친 적이 없으면 NULL.
  edited_at TIMESTAMPTZ,
  -- 운영자가 글을 고정한 시각. 고정하지 않았으면 NULL.
  pinned_at TIMESTAMPTZ
);

CREATE INDEX idx_posts_status_created ON posts (status, created_at DESC);
CREATE INDEX idx_posts_author_id ON posts (author_id);
CREATE INDEX idx_posts_category_created ON posts (category, created_at DESC);
CREATE INDEX idx_posts_pinned ON posts (category, pinned_at) WHERE pinned_at IS NOT NULL;

ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read approved posts"
  ON posts FOR SELECT USING (status = 'approved');

CREATE POLICY "Authors can read own posts"
  ON posts FOR SELECT USING (auth.uid() = author_id);

CREATE POLICY "Anyone can insert pending posts"
  ON posts FOR INSERT WITH CHECK (status = 'pending');

-- 테이블·컬럼 권한
-- RLS는 행만 거르고 컬럼은 거르지 못합니다. anon 키는 브라우저에 공개되므로,
-- 권한을 좁히지 않으면 누구나 REST API로 delete_pin_hash를 읽거나
-- 서버 검증을 건너뛰고 글을 직접 넣을 수 있습니다.
-- author_id도 뺐습니다. 필명을 바꿔 쓴 글들이 한 사람의 글로 묶여 보이기 때문입니다.
-- 그래서 공개 역할에는 안전한 컬럼의 SELECT만 주고, 쓰기는 service_role만 합니다.
REVOKE ALL ON posts FROM PUBLIC, anon, authenticated;
GRANT SELECT (
  id, title, content, author_name, author_link,
  category, tags, image_urls, status, likes, created_at, pinned_at
) ON posts TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON posts TO service_role;

-- 회원 프로필
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nickname TEXT NOT NULL,
  bio TEXT,
  sns_link TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  blocked_at TIMESTAMPTZ, -- 운영자가 차단한 시각. 차단하지 않았으면 NULL.
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can read profiles" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- 정책만으로는 누구나 자기 role을 'admin'으로 바꾸거나 서버 검증 없이 값을 넣을 수 있습니다.
-- 그래서 공개 역할에는 role과 blocked_at을 뺀 컬럼의 SELECT만 주고, 쓰기는 서버(service_role)만 합니다.
REVOKE ALL ON profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, nickname, bio, sns_link, created_at) ON profiles TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON profiles TO service_role;

-- 관리자 기기의 푸시 알림 구독
CREATE TABLE push_subscriptions (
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

-- 첨부 이미지 Storage 버킷
INSERT INTO storage.buckets (id, name, public)
VALUES ('post-images', 'post-images', true)
ON CONFLICT (id) DO NOTHING;

-- 공감 수 증가 (동시 요청에도 누락되지 않도록 DB에서 원자적으로 처리)
CREATE FUNCTION increment_post_likes(post_id UUID)
RETURNS INT
LANGUAGE sql
SET search_path = ''
AS $$
  UPDATE public.posts
     SET likes = likes + 1
   WHERE id = post_id AND status = 'approved'
  RETURNING likes;
$$;

REVOKE EXECUTE ON FUNCTION increment_post_likes(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION increment_post_likes(UUID) TO service_role;

-- 댓글
CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_comments_post_created ON comments (post_id, created_at DESC);
CREATE INDEX idx_comments_created ON comments (created_at DESC);
CREATE INDEX idx_comments_author_id ON comments (author_id);

-- RLS 정책 없음 = 브라우저/anon 접근 완전 차단. 읽기와 쓰기 모두 서버(service_role)를 거칩니다.
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON comments FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON comments TO service_role;

-- 글을 숨기거나 다른 게시판으로 옮기면 고정을 푼다.
-- 게시판 이름만 바뀐 경우는 외래 키 트리거 안에서 실행되어 깊이가 2 이상이므로 고정을 유지한다.
CREATE FUNCTION unpin_moved_post()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.status <> 'approved'
     OR (NEW.category <> OLD.category AND pg_trigger_depth() = 1) THEN
    NEW.pinned_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER unpin_moved_post
  BEFORE UPDATE OF status, category ON posts
  FOR EACH ROW EXECUTE FUNCTION unpin_moved_post();

-- 글 고정. 한 게시판에 3개까지. 동시에 눌러도 넘지 않도록 게시판 행을 잠그고 센다.
-- 결과: 'ok', 'full'(이미 3개), 'missing'(없거나 숨긴 글)
CREATE FUNCTION pin_post(target_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  board TEXT;
BEGIN
  SELECT b.label INTO board
    FROM public.boards b JOIN public.posts p ON p.category = b.label
   WHERE p.id = target_id AND p.status = 'approved'
     FOR NO KEY UPDATE OF b;
  IF board IS NULL THEN RETURN 'missing'; END IF;

  IF (SELECT count(*) FROM public.posts
       WHERE category = board AND pinned_at IS NOT NULL AND id <> target_id) >= 3 THEN
    RETURN 'full';
  END IF;

  UPDATE public.posts SET pinned_at = COALESCE(pinned_at, now())
   WHERE id = target_id AND category = board AND status = 'approved';
  RETURN CASE WHEN FOUND THEN 'ok' ELSE 'missing' END;
END;
$$;

-- 게시판 삭제. 글이 있으면 move_to 게시판으로 옮긴 뒤 지운다.
-- 글이나 세부 게시판이 남아 있으면 외래 키 오류로 전체가 취소된다.
-- 결과: 'ok', 'missing'(없는 게시판), 'bad_target'(옮길 곳이 없거나 자기 자신)
CREATE FUNCTION delete_board(board_id UUID, move_to UUID DEFAULT NULL)
RETURNS TEXT
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  old_label TEXT;
  new_label TEXT;
BEGIN
  SELECT label INTO old_label FROM public.boards WHERE id = board_id FOR UPDATE;
  IF old_label IS NULL THEN RETURN 'missing'; END IF;

  IF move_to IS NOT NULL THEN
    SELECT label INTO new_label FROM public.boards WHERE id = move_to AND id <> board_id;
    IF new_label IS NULL THEN RETURN 'bad_target'; END IF;
    UPDATE public.posts SET category = new_label WHERE category = old_label;
  END IF;

  DELETE FROM public.boards WHERE id = board_id;
  RETURN 'ok';
END;
$$;

REVOKE EXECUTE ON FUNCTION pin_post(UUID) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION delete_board(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION pin_post(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION delete_board(UUID, UUID) TO service_role;
