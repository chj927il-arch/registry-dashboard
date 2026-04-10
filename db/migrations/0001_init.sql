-- 등기부등본 현황 대시보드 스키마
-- ============================================

-- 부동산 기본 정보
CREATE TABLE IF NOT EXISTS properties (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  address     TEXT    NOT NULL,
  detail_addr TEXT,
  prop_type   TEXT    NOT NULL CHECK(prop_type IN ('아파트','빌라','단독주택','상가','토지','오피스텔','기타')),
  area_m2     REAL,
  purpose     TEXT,
  memo        TEXT,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

-- 소유권 현황 (갑구)
CREATE TABLE IF NOT EXISTS ownerships (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id   INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  owner_name    TEXT    NOT NULL,
  owner_type    TEXT    NOT NULL CHECK(owner_type IN ('개인','법인')),
  share_ratio   TEXT    DEFAULT '1/1',
  reg_date      TEXT,
  reg_cause     TEXT,
  memo          TEXT,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

-- 근저당/담보 현황 (을구)
CREATE TABLE IF NOT EXISTS mortgages (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id     INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  creditor        TEXT    NOT NULL,
  max_claim_amt   INTEGER NOT NULL,
  debtor          TEXT    NOT NULL,
  reg_date        TEXT,
  cancel_date     TEXT,
  status          TEXT    NOT NULL DEFAULT '설정' CHECK(status IN ('설정','말소','이전')),
  priority        INTEGER DEFAULT 1,
  memo            TEXT,
  created_at      TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

-- 임차권/전세권 현황 (을구)
CREATE TABLE IF NOT EXISTS leases (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id     INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  lease_type      TEXT    NOT NULL CHECK(lease_type IN ('전세권','임차권','지상권')),
  lessee          TEXT    NOT NULL,
  deposit_amt     INTEGER,
  start_date      TEXT,
  end_date        TEXT,
  status          TEXT    NOT NULL DEFAULT '유효' CHECK(status IN ('유효','만료','말소')),
  floor_info      TEXT,
  memo            TEXT,
  created_at      TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

-- 가압류/압류 현황 (갑구)
CREATE TABLE IF NOT EXISTS attachments (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id     INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  attach_type     TEXT    NOT NULL CHECK(attach_type IN ('가압류','압류','가처분','예고등기','경매개시결정')),
  creditor        TEXT    NOT NULL,
  claim_amt       INTEGER,
  court           TEXT,
  case_number     TEXT,
  reg_date        TEXT,
  cancel_date     TEXT,
  status          TEXT    NOT NULL DEFAULT '유효' CHECK(status IN ('유효','취소','말소')),
  memo            TEXT,
  created_at      TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

-- 인덱스
CREATE INDEX IF NOT EXISTS idx_ownerships_property   ON ownerships(property_id);
CREATE INDEX IF NOT EXISTS idx_mortgages_property    ON mortgages(property_id);
CREATE INDEX IF NOT EXISTS idx_leases_property       ON leases(property_id);
CREATE INDEX IF NOT EXISTS idx_attachments_property  ON attachments(property_id);

-- 샘플 데이터
INSERT INTO properties (address, detail_addr, prop_type, area_m2, purpose) VALUES
  ('서울특별시 강남구 테헤란로 123', '101동 1501호', '아파트', 84.5, '주거용'),
  ('서울특별시 마포구 합정동 456-7', NULL, '빌라', 59.2, '주거용'),
  ('경기도 성남시 분당구 정자동 789', '상가 B-1호', '상가', 132.0, '상업용');

INSERT INTO ownerships (property_id, owner_name, owner_type, share_ratio, reg_date, reg_cause) VALUES
  (1, '홍길동', '개인', '1/1', '2020-03-15', '매매'),
  (2, '김철수', '개인', '1/2', '2019-07-22', '매매'),
  (2, '김영희', '개인', '1/2', '2019-07-22', '매매'),
  (3, '(주)테스트부동산', '법인', '1/1', '2021-11-01', '매매');

INSERT INTO mortgages (property_id, creditor, max_claim_amt, debtor, reg_date, status, priority) VALUES
  (1, 'KB국민은행', 360000000, '홍길동', '2020-03-15', '설정', 1),
  (2, '신한은행', 240000000, '김철수', '2019-07-22', '설정', 1),
  (3, '하나은행', 780000000, '(주)테스트부동산', '2021-11-01', '설정', 1),
  (3, '우리은행', 200000000, '(주)테스트부동산', '2022-05-10', '설정', 2);

INSERT INTO leases (property_id, lease_type, lessee, deposit_amt, start_date, end_date, status) VALUES
  (1, '전세권', '이민준', 400000000, '2022-04-01', '2024-04-01', '만료'),
  (2, '임차권', '박수진', 150000000, '2023-01-15', '2025-01-15', '유효');

INSERT INTO attachments (property_id, attach_type, creditor, claim_amt, court, case_number, reg_date, status) VALUES
  (3, '가압류', '중소기업은행', 50000000, '서울중앙지방법원', '2023카합1234', '2023-08-20', '유효');
