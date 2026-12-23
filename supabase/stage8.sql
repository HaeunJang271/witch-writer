-- 8단계: 게시판 관리와 글 고정. 이미 운영 중인 DB에 실행하세요.
-- 여러 번 실행해도 안전합니다. 지금 있는 게시판과 글은 그대로 남습니다.

-- 게시판. parent_id가 있으면 그 게시판 안의 세부 게시판이다.
-- slug는 주소(?category=)에 쓰고 바뀌지 않는다. label은 화면에 보이는 이름이다.
CREATE TABLE IF NOT EXISTS boards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  label TEXT UNIQUE NOT NULL,
  parent_id UUID REFERENCES boards(id) ON DELETE RESTRICT CHECK (parent_id <> id),
  position INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 처음 한 번만 넣는다. 다시 실행해도 운영자가 지운 게시판이 되살아나지 않는다.
INSERT INTO boards (slug, label, position)
SELECT * FROM (VALUES
  ('diary', '일기·에세이', 1),
  ('tarot', '타로·룬', 2),
  ('herb', '허브·원석', 3),
  ('ritual', '리추얼', 4),
  ('spell', '스펠·시질', 5),
  ('dream', '꿈·직관', 6),
  ('archive', '자료·번역', 7),
  ('free', '자유', 8)
) AS seed (slug, label, position)
WHERE NOT EXISTS (SELECT 1 FROM boards);

-- 목록에 없는 카테고리로 저장된 글이 있으면 그 이름의 게시판을 만든다.
INSERT INTO boards (slug, label, position)
SELECT DISTINCT 'b-' || left(md5(category), 8), category, 100
FROM posts
WHERE category NOT IN (SELECT label FROM boards);

ALTER TABLE boards ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can read boards" ON boards;
CREATE POLICY "Anyone can read boards" ON boards FOR SELECT USING (true);
REVOKE ALL ON boards FROM PUBLIC, anon, authenticated;
GRANT SELECT ON boards TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON boards TO service_role;

-- 게시판 이름을 바꾸면 글의 category도 함께 바뀌고, 글이 있는 게시판은 그냥 지워지지 않는다.
ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_category_fkey;
ALTER TABLE posts ADD CONSTRAINT posts_category_fkey
  FOREIGN KEY (category) REFERENCES boards(label) ON UPDATE CASCADE ON DELETE RESTRICT;
CREATE INDEX IF NOT EXISTS idx_posts_category_created ON posts (category, created_at DESC);

-- 운영자가 글을 고정한 시각. 고정하지 않았으면 NULL.
ALTER TABLE posts ADD COLUMN IF NOT EXISTS pinned_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_posts_pinned ON posts (category, pinned_at) WHERE pinned_at IS NOT NULL;
GRANT SELECT (pinned_at) ON posts TO anon, authenticated;

-- 글을 숨기거나 다른 게시판으로 옮기면 고정을 푼다.
-- 게시판 이름만 바뀐 경우는 외래 키 트리거 안에서 실행되어 깊이가 2 이상이므로 고정을 유지한다.
CREATE OR REPLACE FUNCTION unpin_moved_post()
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
DROP TRIGGER IF EXISTS unpin_moved_post ON posts;
CREATE TRIGGER unpin_moved_post
  BEFORE UPDATE OF status, category ON posts
  FOR EACH ROW EXECUTE FUNCTION unpin_moved_post();

-- 글 고정. 한 게시판에 3개까지. 동시에 눌러도 넘지 않도록 게시판 행을 잠그고 센다.
-- 결과: 'ok', 'full'(이미 3개), 'missing'(없거나 숨긴 글)
CREATE OR REPLACE FUNCTION pin_post(target_id UUID)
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
CREATE OR REPLACE FUNCTION delete_board(board_id UUID, move_to UUID DEFAULT NULL)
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

-- API가 새 테이블을 바로 알아보게 한다.
NOTIFY pgrst, 'reload schema';
