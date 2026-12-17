# RIGUAC 모드용 스프라이트 시트

아이작 원작 그림체(1배 픽셀아트, 1px 검은 외곽선)에 맞춰 새로 그린 시트입니다.
원작 몬스터·보스는 모드에서 게임 파일을 그대로 쓰므로 여기에는 없습니다.

전체 모습은 `preview.png`(4배 확대)에서 볼 수 있습니다.

| 파일 | 칸 크기 | 구성 |
|---|---|---|
| `rigun_head.png` | 32×32 | 아래, 아래 발사, 오른쪽, 오른쪽 발사, 왼쪽, 왼쪽 발사, 위 |
| `rigun_body.png` | 32×32 | 한 줄에 걷기 4프레임 · 줄 순서: 아래, 오른쪽, 왼쪽, 위 |
| `donggyu_face.png` | 64×64 | 기본(1페이즈·점프), 포효(손 파괴 후 강림·착지) |
| `donggyu_hands.png` | 40×40 | 주먹 손, 손가락 손, 그림자 |
| `items/collectible_*.png` | 32×32 | 패드, 훔친 알, 후드티, 주먹, 약, 벌레 |

각 그림은 칸 안에서 가운데·아래 정렬되어 있습니다.

## 다시 만들기 / 고치기
그림은 `tools/modsprites/`의 파이썬 코드에 들어 있습니다(리건은 글자 격자로 한 픽셀씩 그림).
```bash
python3 tools/modsprites/build.py
```

## 원작 + RIGUAC 통합 시트 (아이템 / 몬스터 / 보스)
원작 그림은 저장소에 넣지 않고, **각자 PC의 게임 파일로** 시트를 만듭니다.

1. 아이작 설치 폴더(스팀 → 라이브러리 → 우클릭 → 관리 → 로컬 파일 보기)에서
   `tools/ResourceExtractor/ResourceExtractor.exe` 실행 → `resources` 폴더가 생김
2. 파이썬 설치 후 `pip install pillow`
3. 저장소 폴더에서 실행:
```bash
python tools/catalog/build_catalog.py --resources "C:/경로/The Binding of Isaac Rebirth/resources"
```
리펜턴스 추가 리소스(`resources-dlc3` 등)가 따로 있으면 `--resources`를 한 번 더 붙이세요.

결과: `riguac_catalog/items_sheet.png`, `monsters_sheet.png`, `bosses_sheet.png`
(RIGUAC 그림이 맨 앞 페이지, 그 뒤에 원작. 이 폴더는 깃에 올라가지 않습니다.)
