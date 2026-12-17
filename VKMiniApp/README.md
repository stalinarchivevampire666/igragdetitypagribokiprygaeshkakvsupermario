# GRIBOBAS — VK Mini Apps

App ID: **54973949** · https://vk.ru/app54973949

This target builds from the existing ../Game HTML5 Canvas engine. It does not change the native iOS target or the source game. The VK build initializes VK Bridge, routes sharing to VK's share dialog (shares the game link, not the score), and omits PWA service-worker registration.

## Build and publish
Install Node.js 22+, then from VKMiniApp run:

```sh
npm install
npm run build
npm run deploy
```

Authenticate locally with your VK developer account when requested. Never commit tokens. For a development-only deployment set MINI_APPS_ENVIRONMENT=dev before running deploy. Use the URL returned by the uploader in the corresponding VK developer console settings if required.

## Before catalog moderation
- Verify the generated dist on a local HTTP server, then inside VK on iOS, Android and desktop.
- Check launch, taps, landscape/portrait, pause/background, audio, sharing, and save persistence. Local saves are browser/device-specific, not cloud sync.
- Configure name, category, icon, description, age rating and screenshots in the developer console; review rights for all assets.
- Submit the game for moderation. This repository configuration alone does not publish the game.

Official deployment tool: https://github.com/VKCOM/vk-miniapps-deploy
