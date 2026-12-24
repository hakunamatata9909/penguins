# 펭귄은 뭉쳐야 산다 · 로컬 검증

2026년 12월 12일, Windows에서 별도 브라우저 프로필을 만들어 인터넷 연결을 막고 확인했습니다. 공개·제출·서버 배포는 하지 않았습니다.

## 실행 파일과 범위

- `dist/index.html`과 따로 제공한 `Penguins.html`은 동일한 파일입니다. 2,109,951바이트이며 SHA-256은 `766761b84e396058d70f3cc1965c940dfaffddbd8bd218984d68eaf3407d0237`입니다.
- 파일을 직접 연 경우와 저장소를 쓸 수 없는 로컬 iframe 안에서 첫 코스를 별 3개로 마쳤습니다. 게임 실행 중 외부 HTTP 요청은 없었습니다. 삽입 화면 5종에서 사진을 열고 닫았으며 가로·세로 넘침이 없었습니다.
- Chrome에서 모바일의 터치와 화면 크기를 모의하고 PC 브라우저를 자동 제어했습니다. 모바일 실기기, Safari, 실제 공모전 사이트에 삽입된 화면과 처음 플레이하는 사람의 반응은 확인하지 않았습니다.
- [시작 화면](previews/home.png) · [첫 조준](previews/aim.png) · [가로 반사](previews/rebound.png) · [재도전](previews/retry.png) · [코스 가족사진](previews/rescue.png) · [도전 기록 카드](previews/daily.png)

## 아기 펭귄 합류 소리

- 아기가 합류하는 순간에만 Web Audio로 만든 울음소리를 재생합니다. 음원 다운로드가 필요 없으며, 한 번 만든 여섯 가지 소리를 메모리에서 다시 사용합니다.
- [소리 검사](checks/peep-mix.log)에서 초당 44,100개와 48,000개의 표본으로 여섯 가지 소리를 따로 재생하고 빠르게 연속 재생했습니다. 음악 다섯 곡과 혼합 효과음, 음소거, 왼쪽과 오른쪽의 음량 차이도 검사했습니다.
- [제출용 파일의 설정 검사](checks/peep-settings.log)에서 조준과 취소 중에는 울지 않았습니다. 배경 음악을 켜고 효과음을 끈 채 첫 코스를 마쳤을 때 울음소리는 0회, 다음 코스에서 효과음을 다시 켠 뒤 아기가 두 마리 합류했을 때 2회 재생됐습니다.
- [마우스](checks/peep-pc.log)와 [터치 모의](checks/peep-touch.log)에서 각 발사마다 실제로 시작한 오디오 버퍼 수와 아기 합류 수를 대조합니다. [체험판](checks/peep-trial.log)과 [단독 실행 및 삽입 화면](checks/peep-embed.log)도 별도로 검사합니다.

## 플레이 중 안내 표시

- [12코스 상단](previews/shade.png)의 별 조건과 그 위 코스 정보에 같은 남색 음영을 적용했습니다. [6개 화면](checks/shade-top.log)에서 좌우 폭, 위아래 범위와 일시정지 버튼 작동을 확인했습니다. 음영은 클릭과 터치 입력을 받지 않습니다.

- [11코스 조준 화면](previews/goals.png)에서 목적지에 도착할 경로에만 둥근 배경과 민트색 테두리, 예상 별이 함께 표시됩니다. [마우스](checks/shade-pc.log)와 [터치 모의](checks/shade-phone.log)로 도착 안내의 색상과 테두리를 검사하고, 코스명과 목표, 발사 및 도전 횟수, 얼음 표시와 나머지 안내에 개별 배경과 테두리가 없는지 확인했습니다.
- [화면 크기 22종](checks/shade-layout.log), [첫 코스 조준과 취소](checks/shade-aim.log), [마지막 코스에서 얼음 녹이기](checks/clear-frost.log), [체험판](checks/shade-trial.log), [파일과 삽입 화면](checks/clear-embed.log)을 검사했습니다. 이전 버전에서 찍은 화면과 진행 기록도 아래에 포함되어 있습니다.

## 별 조건과 발사 횟수 표시

- [11코스 마지막 조준](previews/goals.png)과 [도착 결과](previews/goals-won.png)에서 별 세 개의 예상과 결과가 일치합니다. [마우스](checks/goals-pc.log)와 [터치 모의](checks/goals-phone.log)로 조준 중 반사 경고, 취소 시 원상 복구, 물고기 획득과 발사 3 → 2 → 1을 확인했습니다. 도전 잔여 횟수는 그동안 그대로 유지됐습니다.
- [자동 검사 56개](checks/goals-tests.log)를 통과했습니다. 모든 코스에서 별 조건의 최종 상태와 실제 판정을 대조했습니다. [크기 22종](checks/goals-layout.log)에서 상단의 조건, 하단의 남은 발사와 조작 버튼 배치를 검사했습니다.
- [15코스](checks/goals-mobile.log)에서 남은 도전 3 → 2 → 1 → 0, 재시작과 별 세 개 획득을 확인했습니다. [가로 화면](checks/goals-side.log)에서 한 번의 실패와 되돌리기로 두 번 차감되지 않으며 오늘의 도전은 별도 타이머가 표시됩니다.
- [지도와 추가 목표](checks/goals-hunt.log), [조준 예측](checks/goals-aim.log), [체험판의 15개 코스와 별도 진행](checks/goals-trial.log), [파일 단독 실행과 삽입 실행](checks/goals-embed.log)을 점검했습니다.

## 도전 한도 도입 전 퍼즐 배치와 검사 결과

- [03·08·15코스 화면](previews/puzzles.png)에서 입문, 중급, 고급의 차이를 볼 수 있습니다. 1~3은 한두 수로 기본 조작과 반사를 익힙니다. 4~10은 얼음 하나, 11~14는 둘, 15는 셋을 풉니다. 4~15의 길잡이 경로는 마지막 수에도 아기를 구해 별 세 개를 얻습니다. 보너스와 일일 도전은 기존 배치를 유지했습니다.
- [자동 검사 50개](checks/puzzle-tests.log)에서 얼음 충돌과 해제 시점, 한 번에 녹이고 구하기, 물에 빠진 뒤의 복원, 이전 저장 기록과 69회 발사를 확인했습니다. [조준 시작점과 끝점](checks/puzzle-targets.log)은 11종의 화면 크기에서 버튼과 겹치지 않았습니다.
- [Edge 마우스](checks/puzzle-all.log), [Chrome 세로 터치 모의](checks/puzzle-touch.log), [가로 터치 모의](checks/puzzle-orientation.log), [키보드](checks/puzzle-keys.log)에서 25코스와 별 75개, 두 엔딩을 확인했습니다. 이후 이미 깬 코스를 다시 열 때 얼음 설명이 남은 별 목표를 가리던 문제를 수정했습니다. [지도와 목표](checks/puzzle-hunt.log), [마우스](checks/puzzle-frost.log)와 [터치](checks/puzzle-tap.log)에서 15코스의 얼음 세 개, [첫 수 예고](previews/puzzle-aim.png), 되돌리기, 저장 복원, 별 세 개를 재검사했습니다.
- [체험판 검사](checks/puzzle-trial.log)에서 15개 코스를 바로 열고 4종 화면에서 선택 메뉴를 확인했습니다. 별도 브라우저 프로필의 저장값은 그대로였습니다. [오프라인 및 삽입 검사](checks/puzzle-embed.log)에서는 외부 요청이 없었습니다.
- [모의 플레이 96회](checks/puzzle-pace.log) 기준 라운드당 평균 시도 횟수는 1~3에서 1.01회, 4~10에서 1.84회, 11~15에서 3.19회였습니다. [조준 오차 검사](checks/puzzle-tolerance.log)에서는 경로를 아는 상태에서 각도와 세기를 흔들어 25코스 × 3단계 × 250회를 확인했습니다. 최대 ±4도, 세기 ±5.5%포인트에서 본편의 평균 도착 비율은 약 92%였습니다. 실제 사람의 난이도 평가는 포함하지 않습니다.

## 기존 조작 검증 기록

아래 새총과 반사, 사진 관련 표에는 이전 버전에서 진행한 검사도 있습니다. 퍼즐 배치 검사는 `puzzle-`, 도전 한도 도입 직후 검사는 `hearts-`, 이번 별 조건과 발사 표시 검사는 `goals-`로 시작합니다.

### 엄마와 함께 당기는 새총

- [마우스](previews/mouse.png)와 [터치](previews/aim.png)에서 엄마와 고무줄이 함께 뒤로 움직입니다. 발사 방향은 고정된 새총 가운데를 기준으로 결정합니다. 눈더미, 물구멍이나 빙판 끝이 뒤에 있으면 엄마가 물러나는 거리를 줄이되 최대 발사 세기는 유지합니다.
- [PC 검사](checks/spring-pc.log)에서 266.3픽셀에서 344.7픽셀까지, [터치 모의 검사](checks/spring-mobile.log)에서 179.4픽셀에서 232.2픽셀까지 당겼습니다. 두 경우 모두 세기는 이미 100%였고, 엄마의 이동 거리는 1.92, 양쪽 고무줄 길이는 각각 2.433 게임 단위로 유지됐습니다. 목표물과 도착 결과도 같았습니다.
- 놓으면 엄마가 고무줄과 함께 가속해 새총 가운데를 지납니다. 이 시점부터 원래 예측한 궤적과 이벤트가 시작됩니다. 초당 60프레임으로 계산해 손을 뗀 직후의 움직임과 고무줄 간격을 확인했습니다. [자동 검사 47개](checks/spring-tests.log)에는 64개 예시 경로의 발사 속도 연결과 출발 위치별 360방향 당김 검사도 들어 있습니다.
- [마우스 검사](checks/spring-mouse.log)에서 누르기 시작한 지점을 세 번 바꾸고 같은 위치에서 놓았습니다. 세 번 모두 저장된 각도와 세기가 같았습니다. 한 번 클릭하거나 새총 가운데로 돌아와 놓기, 우클릭, Esc를 사용하면 기회가 줄지 않았습니다. 오늘의 도전도 발사 전까지 02:30을 유지했습니다.
- [기본 검사](checks/spring-tests.log)에서 가로·세로 화면으로 바꾸어 새총 중심선을 좌우로 1픽셀씩 넘어가며 놓는 경우까지 확인했습니다. 마우스는 놓는 순간의 좌표를 사용합니다. 터치는 손을 떼며 미세하게 흔들리면 직전 화면의 조준을 유지합니다. 새총 가운데의 취소 영역으로 돌아오면 취소가 우선입니다.
- 화면 가장자리에서는 필요한 당김 거리를 줄였습니다. [11개 창 크기](checks/axis-targets.log)에서 64개 예시 경로의 시작점과 끝점이 버튼과 겹치지 않았습니다. [5종 화면의 손 시범](checks/spring-controls.log)을 그대로 따라가 첫 코스의 별 3개를 얻었습니다.

### 벽에 닿기 전과 후

- 10코스 ‘태풍의 눈’에서 엄마를 기준으로 오른쪽 87픽셀, 위쪽 252픽셀까지 당겼습니다. [수정한 조준 화면](previews/heading.png)에서 엄마가 왼쪽 아래를 봅니다. 흰 화살표는 가까운 벽의 첫 충돌 지점이고 하늘색 점선은 반사 뒤의 경로입니다. [개발 빌드 검사](checks/spring-hit.log)로 새총의 가운데가 고정된 채 엄마가 첫 진행 방향의 반대로 물러나는지 확인하고, 초당 120회로 계산한 48프레임에서 실제 충돌 시점에 방향이 바뀌는지 확인했습니다.
- [마우스](checks/spring-wall.log)와 [터치 모의 입력](checks/spring-touch-wall.log)에서 같은 각도와 최대 세기를 기록해 한 수로 아기 한 마리를 모았습니다. [재도전](checks/axis-retry.log), [취소와 방향 안내](checks/spring-nav.log), [그래픽 복구](checks/spring-recovery.log)도 확인했습니다.
- 이전 새총 버전의 기록은 `spring-`으로 시작합니다. [Edge 마우스](checks/spring-all.log)와 [Chrome 세로 터치 모의 입력](checks/spring-touch.log)으로 각각 25코스, 별 75개와 두 엔딩을 확인했습니다. 아래 표와 시간·난이도 추정은 이전 버전의 누적 검증 결과도 포함합니다.

### 모험과 기념사진

| 항목 | 확인한 내용 |
| --- | --- |
| 기본 검사 | 코스, 물리, 길잡이, 추종, 모델과 저장 등 47개 자동 테스트 통과 |
| Edge 마우스, 1440×900 | 25코스, 별 75개, 두 엔딩, 새 목도리 5개 착용, 코스 6곳과 엔딩 2종 사진 저장, 새로고침 뒤 진행 유지 |
| Chrome 터치 모의 환경 | 세로 390×844와 가로 844×390, 화면 배율 2에서 같은 전 구간 통과 |
| 추가 화면 검사 | 소스를 풀고 다시 빌드한 파일로 Chrome 320×568과 Edge 768×1024, 터치 모의 환경 배율 2에서 각각 25코스와 별 75개, 두 엔딩까지 확인 |
| 키보드와 절전 화질 | Tab, Enter, Esc로 메뉴와 지도를 탐색하고 H와 Space로 25코스 통과. 조준 취소, 길잡이를 켠 채 R로 재시작, Z로 되돌리기, 별 75개와 두 엔딩까지 확인 |
| 엔딩 진입 | 74개에서 1코스를 다시 깨고 마지막 별 획득. 15코스 또는 마지막 별 획득 직후 지도를 먼저 열어도 새 엔딩이 재생되고 이후에는 앨범에서 다시 볼 수 있음 |
| 수집과 저장 | 코스 25개의 남은 목표와 별 누적, 단축 기록, 일시정지 후 지도에서 같은 코스 재선택, 저장 불가 안내와 세션 내 진행, 날짜별 기록 보존 |
| 엽서와 사진 | 테스트용 기록으로 챕터 엽서 5종과 두 엔딩을 포함한 7장을 꺼내 1000×1200 PNG로 저장. 별도 개발 빌드에서 코스 가족사진 25종과 정밀·절전 화질별 출력도 확인 |
| 화면 복구 | 조준 중과 미끄러지는 동안 각각 WebGL 컨텍스트를 중단하고 복구. 출발 전 조준은 취소되고, 출발한 수는 한 번만 적용됨 |
| 장시간 전환 | 개발 빌드에서 34가지 장면을 10번씩 열었을 때 같은 장면의 렌더러 자원 수와 화면 개체 수가 일정함 |

마우스와 터치 검사는 준비한 경로를 입력 이벤트로 전송했습니다. 키보드 검사는 경로 데이터를 읽지 않고 화면의 길잡이를 사용했습니다. 엔딩 분기와 사진 검사는 특정 조건을 빠르게 확인하기 위해 별도의 저장 기록을 준비했습니다. 실제 게임 파일에 테스트 기록은 들어 있지 않습니다.

이번 버전의 본편 15코스에는 아기가 66마리, 보너스 10코스까지 합하면 116마리입니다. [보너스 지도](previews/bonus.png)와 [모든 별 기념사진](previews/postcard.png)은 후반부 내용을 담고 있습니다.

### 이전 버전의 조작과 난이도

- 기존에 손과 캐릭터에 각각 뜨던 조준선을 한 경로로 합쳤습니다. 390×844 터치 모의 화면에서 왼쪽으로 184픽셀 당겨 세기 100%와 한 번의 반사를 확인했습니다. 되돌린 후 아래로 118픽셀 당길 때 세기 66%, 아기 두 마리와 별 세 개가 예고되고, 시작점으로 돌아와 취소한 뒤 다시 당겨 같은 결과를 얻었습니다.
- 손 시범의 실제 시작·끝 좌표를 읽어 따라 했습니다. 390×844, 844×390, 926×521, 1366×768, 1440×900에서 첫 코스를 한 번에 끝내고 별 3개를 얻었습니다.
- 놓기 직전 마지막 표시와 손끝 위치가 2.5 또는 5 CSS 픽셀 어긋나는 3,072가지 합성 입력을 검사했습니다. [마지막 표시를 보존하지 않은 대조군](checks/axis-lift-baseline.log)에서는 도착이나 보상 등을 놓친 경우가 526건, 끝점이 0.41 게임 단위 넘게 바뀐 경우가 1,582건이었습니다. [보정 후](checks/axis-lift.log) 두 경우 모두 0건이었습니다. 이 수치는 마지막 화면을 그린 뒤 추가 입력이 들어오는 모의 조건에 한정됩니다.
- 미리 아는 경로를 기준으로 각도와 세기에 오차를 더해 25코스 × 3단계 × 400회 시험했습니다. 최대 ±4도, 세기 ±5.5%포인트 오차에서 본편과 보너스의 평균 도착 비율은 각각 약 94%였습니다. 실제 플레이어의 성공률을 측정한 수치는 아닙니다.
- 물에 빠지는 32% 경로를 되돌린 뒤 화면의 권장 세기 46%로 고쳐 모든 목표를 달성했습니다. 방향이 반대일 때의 안내, 화면 회전, 입력 취소, 재조준 중 이전 궤적 숨김도 점검했습니다.
- 한 챕터에 5코스씩 두었습니다. 예전 3·11·16·21·26코스는 모험에서 제외했고 그중 3·11코스는 일일 도전에 남겼습니다. 저장 형식 1의 코스 30개를 각각 확인했습니다. 기존에 연 목도리와 날짜별 최고 기록은 보존하고, 알 수 없는 옛 첫 기록과 엔딩 시간은 비워 둡니다.

## 도전 한도 도입 전 플레이 시간 추정

[모의 플레이](checks/puzzle-pace.log)에서는 `test/pace.mjs`가 주변의 아기, 물고기, 벽 반사와 이동 기믹을 살펴 자유 조준으로 시도합니다. 모의 플레이어가 본편은 세 번, 별 수집은 다섯 번 실패하면 정해진 길잡이 경로를 사용합니다. 이동과 발사 애니메이션, 결과 화면, 재도전, 힌트 확인과 화면 전환도 반영했습니다.

| 한 수를 생각하고 미는 시간 | 첫 엔딩까지 | 시작부터 별 75개까지 |
| --- | --- | --- |
| 3초 | 9분 20초 | 21분 31초 |
| 4초 | 10분 51초 | 25분 03초 |
| 5초 | 12분 22초 | 28분 35초 |
| 6초 | 13분 54초 | 32분 07초 |

모의 플레이 96회의 평균입니다. 첫 엔딩 약 10분과 전체 약 30분은 설계 목표입니다. 게임 안의 ‘나의 발자국’은 메뉴·일시정지·오늘의 도전을 제외하고 모험의 빙판에서 보낸 시간을 기록합니다.

## 오늘의 도전과 화면 성능

- 한국 시간 2026년 12월 12일의 배치에서 첫 출발 전 02:30 고정과 일시정지 도중 시간 정지를 확인했습니다. 정지 구간을 제외한 입력부터 결과 표시까지 150.391초였습니다.
- 별도 세션에서 도전을 연속 두 번 열었습니다. 첫 판은 한 코스만 완주한 뒤 기다렸고 두 번째 판은 빠르게 24코스를 완주한 뒤 기다렸습니다. 각각 150.411초, 150.223초 뒤 결과가 나왔습니다. 첫 기록 800점과 최고 기록 19,200점이 새로고침 후에도 각각 남고, 모험 시간과 모험의 별은 그대로였습니다. 두 번째 판에서는 아기 84마리를 모았습니다. [실행 기록](checks/final-race.log)
- 점수 예고는 드래그 도중의 중간 입력과 최종 위치를 구분하기 위해 화면의 세기가 최종값에 도달한 뒤 읽었습니다. 들어온 점수와 예고가 일치하는지도 코스마다 확인했습니다.
- 개발 빌드 15코스의 1300×800 화면에서 각 설정을 약 3초간 측정했습니다. 정밀은 약 60fps, 절전은 약 36fps였습니다. 한 프레임에 그리는 삼각형은 각 표본에서 259,402개와 139,254개였습니다. 자동 화질은 기기에 따라 달라지며 이 PC의 짧은 측정을 다른 기기의 성능으로 볼 수 없습니다. [측정 기록](checks/final-profile.log)

## 펭귄 모델

엄마와 아기 각각에 정밀형과 경량형이 있습니다. 양쪽 날개는 몸통에서 이어진 하나의 폐곡면입니다. 어깨 주변의 가중치를 보간하고, 메인 화면에서는 각 개체가 다른 시간에 눈을 감습니다.

| 모델 | 정밀형 삼각형 | 경량형 삼각형 |
| --- | --- | --- |
| 엄마 | 15,276 | 4,274 |
| 아기 | 14,556 | 3,770 |

기존 모델 제작 단계에서 네 가지 메시마다 몸통과 날개의 연결 및 방향을 확인하고 자세 표본 50개씩에서 자기 교차를 검사했습니다. 블렌더 파일을 다시 열어 세 펭귄의 양쪽 눈이 함께 감기는 키를 프레임별로 확인했습니다. GLB 두 파일의 셰이프 키, 본과 계층도 확인했습니다. 당시 [블렌더 검사](checks/blender.log)와 [날개 검사](checks/wing-test.log)를 함께 보존했습니다.

이번 화면 검사는 개체별로 다른 시점의 눈 깜빡임과 메인 화면에서 각각 눌렀을 때의 반응을 확인했습니다. 가로·세로·정사각형 등 네 종류의 화면에서 확인했습니다. 개발 빌드에서 음악 5곡, 연속 합류 소리와 좌우 울음소리의 출력도 확인했습니다.

## 다시 검사하기

Node.js 24와 설치된 Chrome, Edge를 사용한 PowerShell 예시입니다. `npm ci`는 패키지 캐시가 없으면 인터넷이 필요합니다. 브라우저 검사는 프로젝트 폴더 옆의 `visuals`, `qa`에 사진과 결과를 저장합니다. 이번 검사 기록은 [checks](checks)에 있습니다. 이름이 `archive-`로 시작하는 기록은 압축을 풀고 다시 만든 실행 파일로 확인한 결과입니다. 한글과 공백이 포함된 파일 이름에서도 실행했습니다. `FINAL`은 빈 문자열을 제외한 값을 설정하면 배포용 파일로 전환됩니다.

```powershell
npm ci
npm test
npm run build
npm run dev
$env:FINAL = ""
node test/spring.mjs
node test/spring.mjs mobile
node test/lift.mjs --baseline
node test/lift.mjs
node test/pace.mjs 96 puzzle-pace
node test/tolerance.mjs 250 puzzle-tolerance
node build.mjs --trial
node test/trial.mjs

$env:FINAL = "1"
$env:CHANNEL = "chrome"
node test/embed.mjs
node test/peeps.mjs
node test/shade.mjs
node test/goals.mjs
node test/goals.mjs mobile
node test/hearts.mjs
node test/hearts.mjs mobile
node test/heart-retry.mjs
node test/heart-layout.mjs
node test/frost.mjs
node test/frost.mjs mobile
node test/mouse.mjs
node test/facing.mjs
node test/facing.mjs mobile
node test/targets.mjs
node test/controls.mjs
node test/gesture.mjs
node test/keyboard.mjs
node test/milestones.mjs
node test/checks.mjs mobile
node test/navigation.mjs mobile
node test/recovery.mjs mobile
node test/retry.mjs mobile
node test/photos.mjs

$env:SIZE = "390x844"
$env:DPR = "2"
node test/forecast.mjs mobile
node test/gallery.mjs mobile
$env:LABEL = "touch"
node test/campaign.mjs mobile
$env:SIZE = "844x390"
$env:LABEL = "landscape"
node test/campaign.mjs mobile
$env:SIZE = "412x892"
$env:LABEL = "daily"
node test/daily.mjs
$env:LABEL = "two-runs"
node test/challenge.mjs

$env:CHANNEL = "msedge"
$env:SIZE = "1440x900"
$env:DPR = "1"
$env:LABEL = "edge"
node test/checks.mjs
node test/campaign.mjs
```

오늘의 도전은 시계를 가속하지 않습니다. `daily.mjs`는 한 번, `challenge.mjs`는 연속 두 번의 150초를 실제로 기다립니다. 한국 시간 자정에 걸치지 않게 실행하세요. 코스 순서가 매일 바뀌므로 같은 스크립트의 점수도 날짜에 따라 달라집니다.

화면별 세부 검사는 개발 빌드에서 수행합니다.

```powershell
Remove-Item Env:FINAL, Env:LABEL, Env:SIZE, Env:DPR -ErrorAction SilentlyContinue
$env:CHANNEL = "chrome"
npm run dev
node test/facing.mjs
node test/facing.mjs mobile
node test/startup.mjs
node test/profile.mjs
node test/portrait.mjs
node test/greeting.mjs
node test/moments.mjs
node test/prints.mjs
node test/soak.mjs 10
node test/sound.mjs
```

소개 영상은 게임의 실제 장면에 미리 정한 조작과 진행 기록을 적용하고 60분의 1초 간격으로 그려 편집했습니다. 기기 성능 측정용 영상은 아닙니다. `npm run dev` 후 `FINAL`을 해제하고 FFmpeg를 사용할 수 있는 환경에서 `node test/reel.mjs full`을 실행하면 프로젝트 옆의 `visuals/reel`에 30초 영상을 다시 만들 수 있습니다.

마우스 조작 시범은 `node test/controls-reel.mjs mouse full`로 만들 수 있습니다. `visuals/pull-mouse/final.mp4`에 12초 영상이 저장됩니다. 위로 당겨서 아래로 출발하기, 되돌리기, 왼쪽으로 당겨서 이글루로 가기를 순서대로 보여 줍니다. 포인터 위치에 화살표와 설명 자막을 덧붙였습니다.

같은 환경에서 `node test/controls-reel.mjs full`을 실행하면 `visuals/pull-touch/final.mp4`에 12초짜리 세로 조작 시범이 만들어집니다. 왼쪽으로 184픽셀 당기기, 되돌리기, 아래로 118픽셀 당기기을 실제 터치 이벤트로 전송합니다. 손가락 위치 표시와 화면 아래 자막은 시범 영상에만 들어갑니다. `full` 없이 실행하면 장면별 확인용 이미지와 음향만 만듭니다.

