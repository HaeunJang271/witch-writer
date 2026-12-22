-- 2단계: 이미지 첨부. schema.sql을 실행한 뒤 이어서 실행하세요. 여러 번 실행해도 안전합니다.

ALTER TABLE posts ADD COLUMN IF NOT EXISTS image_urls TEXT[] DEFAULT '{}';

-- 공개 역할은 허용한 컬럼만 읽을 수 있으므로 새 컬럼도 열어 줘야 합니다.
-- 이 줄이 빠지면 글 목록 전체를 불러오지 못합니다.
GRANT SELECT (image_urls) ON posts TO anon, authenticated;

-- Storage 버킷 (또는 Dashboard > Storage에서 public 버킷 'post-images'를 직접 생성)
INSERT INTO storage.buckets (id, name, public)
VALUES ('post-images', 'post-images', true)
ON CONFLICT (id) DO NOTHING;
