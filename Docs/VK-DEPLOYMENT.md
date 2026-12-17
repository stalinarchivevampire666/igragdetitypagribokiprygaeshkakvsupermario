# Автоматическая публикация в VK Mini Apps

VK Mini Apps предоставляет официальный CLI для загрузки статического приложения в VK hosting: [`@vkontakte/vk-miniapps-deploy`](https://github.com/VKCOM/vk-miniapps-deploy). Workflow `.github/workflows/deploy-vk-mini-app.yml` проверяет игру и загружает содержимое `Game/` в production. При успешной загрузке CLI обновляет production URL приложения VK.

## Однократная настройка

1. В настройках приложения VK Developers создай service access token для деплоя приложения. Не публикуй его и не добавляй в Git.
2. В GitHub открой **Settings → Secrets and variables → Actions**.
3. Добавь repository variable `VK_APP_ID` с числовым ID своего VK Mini App.
4. Добавь repository secret `MINI_APPS_ACCESS_TOKEN` со service token из VK.
5. После проверки реквизитов включи автоматический production deploy, создав variable `VK_DEPLOY_ENABLED` со значением `true`.

После этого изменение файлов `Game/` и push в `main` или `localization-appstore-v1.0.0` запустит тесты и production deploy. Запуск вручную доступен в **Actions → Deploy VK Mini App → Run workflow**. Ручной запуск намеренно не требует `VK_DEPLOY_ENABLED`, но всё равно требует ID и токен. Успешный job в Actions подтверждает ответ VK CLI; проверь production URL приложения в VK Developers.

Workflow использует официальный CLI с закреплённой версией 1.0.4 и `MINI_APPS_ENVIRONMENT=production`. Токен имеет право выкладывать приложение — храни его только в GitHub Secrets и отзови в VK, если он утёк. Без реального ID и токена деплой намеренно завершится с диагностикой, а не будет считать публикацию успешной.

## Важно

Это автоматизация production-релиза. Push в перечисленные ветки обновляет опубликованную игру в VK после прохождения тестов. До включения `VK_DEPLOY_ENABLED` проверь, что `VK_APP_ID` относится к нужному приложению и токен выдан для него.
