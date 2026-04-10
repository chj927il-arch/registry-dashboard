# 등기부등본 현황 대시보드

부동산 등기부등본 데이터를 관리하는 풀스택 대시보드입니다.

## 🏗️ 아키텍처

```
registry-dashboard/
├── frontend/          # React + Vite + Tailwind → Cloudflare Pages
├── worker/            # Hono.js API → Cloudflare Workers
├── db/
│   └── migrations/    # D1 스키마 및 샘플 데이터
└── .github/workflows/ # CI/CD 자동 배포
```

| 레이어 | 기술 | 배포 |
|--------|------|------|
| 프론트엔드 | React 18 + Vite + Tailwind CSS | Cloudflare Pages |
| 백엔드 API | Hono.js (TypeScript) | Cloudflare Workers |
| 데이터베이스 | Cloudflare D1 (SQLite) | Cloudflare D1 |

## ✨ 기능

- **대시보드** – 전체 통계 요약, 물건 유형 분포 차트, 근저당 현황, 최근 등기 타임라인
- **부동산 현황** – 물건 등록/조회/삭제, 주소 검색, 유형 필터
- **근저당/담보** – 채권최고액 관리, 순위별 정렬, 설정/말소/이전 상태
- **임차권/전세권** – 전세권·임차권·지상권, 보증금 합계, 만료일 추적
- **가압류/압류** – 위험 알림 배너, 유형별/상태별 필터, 청구금액 집계

## 🚀 초기 설정 (처음 한 번만)

### 1. 저장소 클론 및 의존성 설치

```bash
git clone https://github.com/<your-org>/registry-dashboard.git
cd registry-dashboard
npm run install:all
```

### 2. Cloudflare D1 데이터베이스 생성

```bash
cd worker
npx wrangler login
npx wrangler d1 create registry-dashboard
```

출력된 `database_id`를 복사해서 `worker/wrangler.toml`의 `YOUR_D1_DATABASE_ID` 두 곳을 교체합니다.

```toml
[[d1_databases]]
binding = "DB"
database_name = "registry-dashboard"
database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"   # ← 여기
```

### 3. 로컬 DB 초기화 (샘플 데이터 포함)

```bash
npm run db:migrate:local
```

## 💻 로컬 개발

```bash
# Worker + Frontend 동시 실행
npm run dev

# 개별 실행
npm run dev:worker    # http://localhost:8787
npm run dev:frontend  # http://localhost:5173
```

> Vite의 proxy 설정으로 `/api` 요청은 자동으로 Worker로 전달됩니다.

## 🌐 배포

### 수동 배포

```bash
# Worker 배포
cd worker
npm run deploy

# 원격 DB 마이그레이션
npm run db:migrate:remote

# 프론트엔드 빌드 & 배포
cd ../frontend
VITE_API_URL=https://registry-dashboard-api.<subdomain>.workers.dev/api npm run build
npx wrangler pages deploy dist --project-name=registry-dashboard
```

### GitHub Actions 자동 배포 (권장)

GitHub 저장소 → **Settings → Secrets and variables → Actions**에 아래 시크릿을 추가합니다:

| 시크릿 이름 | 설명 | 획득 방법 |
|------------|------|----------|
| `CLOUDFLARE_API_TOKEN` | Cloudflare API 토큰 | [대시보드](https://dash.cloudflare.com/profile/api-tokens) → Edit Cloudflare Workers 템플릿 |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare 계정 ID | 대시보드 우측 사이드바 |
| `VITE_API_URL` | Worker API 주소 | `https://registry-dashboard-api.<subdomain>.workers.dev/api` |

설정 완료 후 `main` 브랜치에 push하면 자동으로 배포됩니다.

- `worker/` 변경 → Worker 자동 배포
- `frontend/` 변경 → Pages 자동 배포

## 📡 API 엔드포인트

| Method | Path | 설명 |
|--------|------|------|
| GET | `/api/dashboard/summary` | 전체 통계 요약 |
| GET | `/api/dashboard/timeline` | 최근 등기 변동 20건 |
| GET/POST | `/api/properties` | 부동산 목록/등록 |
| GET/PUT/DELETE | `/api/properties/:id` | 부동산 상세/수정/삭제 |
| GET/POST | `/api/mortgages` | 근저당 목록/등록 |
| PUT/DELETE | `/api/mortgages/:id` | 근저당 수정/삭제 |
| GET/POST | `/api/leases` | 임차권 목록/등록 |
| PUT/DELETE | `/api/leases/:id` | 임차권 수정/삭제 |
| GET/POST | `/api/attachments` | 가압류 목록/등록 |
| PUT/DELETE | `/api/attachments/:id` | 가압류 수정/삭제 |
| GET/POST | `/api/ownerships` | 소유권 목록/등록 |
| PUT/DELETE | `/api/ownerships/:id` | 소유권 수정/삭제 |

쿼리 파라미터: `?property_id=1`, `?status=설정`, `?type=아파트`, `?search=강남`

## 🗂️ 프로젝트 구조 상세

```
frontend/src/
├── api/client.ts          # API 호출 함수 모음
├── pages/
│   ├── DashboardPage.tsx  # 대시보드 (통계 + 차트)
│   ├── PropertiesPage.tsx # 부동산 현황 CRUD
│   ├── MortgagesPage.tsx  # 근저당/담보 CRUD
│   ├── LeasesPage.tsx     # 임차권/전세권 CRUD
│   └── AttachmentsPage.tsx# 가압류/압류 CRUD
└── App.tsx                # 레이아웃 + 라우팅

worker/src/
├── index.ts               # Hono 앱 진입점 + 미들웨어
└── routes/
    ├── dashboard.ts       # 집계 쿼리
    ├── properties.ts      # 부동산 CRUD
    ├── ownerships.ts      # 소유권 CRUD
    ├── mortgages.ts       # 근저당 CRUD
    ├── leases.ts          # 임차권 CRUD
    └── attachments.ts     # 가압류 CRUD
```
