# Quire Extensions

[Quire](https://github.com/Polar-Little-Lab/Quire)에서 확장 관리 → GitHub 목록 새로고침을 선택하세요. 변경 미리보기 후 탭에 반영할 수 있습니다.

## 확장 만들기

1. Node.js 22에서 extensions/community.bullet.json을 복제합니다. 파일 이름과 id를 community.고유이름 형식으로 맞추고 이름, 작성자, 설명과 세 자리 버전을 작성합니다.
2. steps에는 trim(줄 끝 공백), unique(중복 제거), sort(문자 코드순) 또는 rx(찾기와 바꾸기)를 최대 32개 넣습니다. rx는 find, replace, rx(정규식 사용), exact(대소문자 구분)를 모두 지정합니다. example.input과 example.output에 동작 예시를 넣습니다.
3. npm test를 실행해 예시와 형식을 검증하고 dist의 JSON 파일로 Quire의 파일 설치를 시험합니다. extensions 하위의 변경만 PR로 제출하세요. 기존 확장은 ID와 작성자를 유지하고 버전을 올리세요.

임의 코드, 네트워크, 파일 접근을 허용하지 않습니다. 작성자 이름은 자기 신고입니다. 검토자는 PR에서 정규식의 비용과 변환 범위, 작성자 변경, 기존 버전과의 차이를 확인하세요. main에 반영하면 Actions가 커밋별 Release를 먼저 올리고 catalog 브랜치의 catalog.json을 갱신합니다. 클라이언트는 GitHub의 커밋 서명 확인 결과와 파일별 SHA-256을 검사합니다.
