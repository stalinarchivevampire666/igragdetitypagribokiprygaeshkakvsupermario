# игра, где ты типа грибок и прыгаешь как в супермарио

[План развития и выхода в App Store](ROADMAP.md) · [Проверки iOS](https://github.com/stalinarchivevampire666/igragdetitypagribokiprygaeshkakvsupermario/actions/workflows/ios.yml)

Аркада для iPhone с управлением одним касанием. Гриб сам отскакивает от шляпы. Когда грибник окажется под ним, коснись любой точки экрана. На компьютере работают клик и пробел, для паузы нажми P.

- Попадание приносит 10 очков, удар по центру — 25. Серия увеличивает множитель до ×10.
- После девяти шляп выходит босс. Три удара сбивают корону и возвращают одно сердце.
- Опыт за точные удары, боссов и задания открывает пять уровней. Монеты и награды за задания открывают шесть вариантов внешности.
- Результаты и прогресс хранятся на устройстве.

## Запуск на iPhone

Открой `TipaGribok.xcodeproj` в Xcode на Mac. Выбери схему TipaGribok и симулятор iPhone с iOS 16 или новее. Для запуска на устройстве в Signing & Capabilities укажи свою команду и свободный Bundle Identifier. Нажми Run.

Игра загружает локальные файлы из `Game/`. Оболочка SwiftUI и WebKit добавляет тактильный отклик, системное меню отправки результата и паузу при сворачивании.

## Веб-версия

Открой `Game/index.html` в браузере или запусти из корня проекта `python3 -m http.server 8080 --directory Game` и перейди на [localhost](http://localhost:8080). Сборка и сетевые библиотеки не требуются.

## Проверка

```sh
node Tests/game.cjs
xcodebuild -project TipaGribok.xcodeproj -scheme TipaGribok -configuration Debug -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
```

Первая команда проверяет механику игры через Node.js. Для второй нужны macOS и Xcode. Шрифт Nunito распространяется по [SIL Open Font License](Game/OFL.txt).

