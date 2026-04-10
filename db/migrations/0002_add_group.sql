-- 물건 그룹(지점) 구분 컬럼 추가
ALTER TABLE properties ADD COLUMN group_name TEXT;

-- 기존 샘플 데이터 그룹 지정
UPDATE properties SET group_name = '샘플' WHERE group_name IS NULL;
