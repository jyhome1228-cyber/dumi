# 듀미의 숲 — V0.15

2D 육성·생존 게임. 정적 웹 앱이며 서버, 유료 결제, API 키가 필요하지 않습니다.

- index.html: 공식 홈페이지 (https://dyumi.site/)
- game/index.html: 실제 게임 화면 및 UI (https://dyumi.site/game/)
- home.css: 공식 홈페이지 및 가이드 공통 디자인
- account-modern.css: 인게임 계정 팝업 UI
- 게임의 상대 리소스 경로는 game/index.html의 `<base href="/">`로 루트에 연결됩니다.
- game.js: 조작, 전투, 등급 연출, 수정체와 생명구슬, 이동 발판, 적 등장 밸런스
- rules.js: 피해 및 성장 규칙
- collection.js: 40종 도감 및 수정체 확률
- records.js: 로컬 기록 저장
- assets-*.js, assets-loader.js: 압축된 이미지와 색상 팔레트 로더

GitHub Pages에서 main 브랜치의 루트(/)를 배포 대상으로 선택하거나 로컬 정적 웹 서버로 실행하세요.

수정체 필드 등장 기회: 게임당 20%. 녹이기 성공: 40%. 귀환 완료 시 추가 수정체 1개. 플레이 기록은 브라우저별로 보관됩니다.
