# Programmer Humor

## 무엇

개발자 유머 사이트입니다. <https://programmer-humor.github.io>
화면 코드는 Dev-Event-Web 의 유머에서 옮겨 왔고, 앞으로는 이 저장소에서 고칩니다.

## 명령

- `npm install` — 패키지 설치
- `npm run data` — API 에서 데이터 받기
- `npm run dev` — 개발 서버(5000 포트). 먼저 `npm run data` 를 돌립니다
- `npm test` — 테스트
- `npm run build` — 데이터 → 빌드 → sitemap → 점검. 결과는 `out/`
- `npm run preview` — `out/` 을 4173 포트로 열기

## 배포

`main` 에 push 할 때, 매일 KST 00:05, 수동으로 실행할 때 배포합니다.
새 유머는 다음 빌드에 나옵니다. 점검이 실패하면 배포되지 않고 이전 배포가 남습니다.

## 광고 · 분석 태그

`pages/_document.tsx` 와 `site.config.json` 에 있습니다. 자동 광고 스크립트는 유머 화면에만 싣습니다.
