# 신바람 현황 (Sinbaram Status Board)

여러 사용자가 함께 사용하는 신규처(신바람) 게시판 웹앱입니다.

## 주요 기능
- 📸 이메일 스크린샷에서 신규처 정보 자동 추출 (Claude AI)
- 🔄 한 번에 여러 이미지 일괄 업로드 (자동 재시도, 동시 처리 제한)
- 🚫 중복 자동 감지 (병원명 + 주소 기준)
- 👥 담당자 관리 (최대 8명, 색상 커스터마이징)
- 🎯 담당자별 필터 + 개인 현황판
- ✅ 코드/처방 O·X 상태 토글
- 📝 게시글별 현황 메모
- 🗑️ 다중 선택 일괄 삭제
- 📱 모바일 완벽 지원
- ☁️ **공유 데이터** — 모든 사용자가 실시간으로 같은 데이터 확인/수정 가능

## 빠른 시작

### 1. Supabase 프로젝트 만들기 (무료)

1. https://supabase.com 가입 후 새 프로젝트 생성
2. 프로젝트 만들어지면 좌측 메뉴 **SQL Editor** 클릭
3. `supabase/schema.sql` 파일의 내용을 그대로 복사해서 실행
4. **Settings → API** 에서 다음 두 값을 복사해두기:
   - `Project URL` (예: `https://xxx.supabase.co`)
   - `anon public key`

### 2. Anthropic API 키 발급

1. https://console.anthropic.com 가입
2. **API Keys** 메뉴에서 새 키 발급
3. 결제수단 등록 (이미지 분석 1장당 약 $0.01)

### 3. 로컬에서 실행

```bash
npm install
cp .env.example .env.local
# .env.local 파일을 열어 위 3개 값을 채워넣기
npm run dev
```

브라우저에서 http://localhost:5173 접속

### 4. 배포 (Vercel - 무료 추천)

1. 이 폴더를 GitHub 리포지토리에 푸시
2. https://vercel.com 가입 → New Project → GitHub 리포지토리 선택
3. **Environment Variables** 섹션에 `.env.local`의 3개 값을 그대로 입력:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `ANTHROPIC_API_KEY` (이건 서버사이드용이라 `VITE_` 접두사 없음)
4. Deploy 클릭 → 완료되면 URL 공유

배포된 URL을 함께 사용할 사람들에게 공유하면, 모두가 같은 게시판을 보고 수정할 수 있습니다.

## 기술 스택
- **프론트엔드**: React 18 + Vite + Tailwind CSS
- **백엔드 함수**: Vercel Serverless Functions (`api/extract.js`)
- **데이터베이스**: Supabase (PostgreSQL + 실시간 구독)
- **AI**: Claude Sonnet 4 (이미지 분석)

## 보안 메모
- Anthropic API 키는 절대로 프론트엔드에 노출되지 않습니다 (서버 함수 경유)
- 누구나 접근 가능한 게시판이므로, 외부에 공개하지 않으려면 Vercel의 Password Protection 등을 사용하세요
