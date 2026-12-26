# Mobile build (Google Play)

Capacitor 7 shell around the mobile web bundle. Separate from the Steam build; nothing is shared between their outputs.

```
node tools/release.mjs mobile        # dist/mobile/www (no Quit/Fullscreen, effects as AAC .m4a)
cd mobile && npm install && npx cap sync android
python3 tools/mobile_icons.py        # launcher icons and splash (only after `npx cap add android`)
cd mobile/android && ./gradlew bundleRelease   # app/build/outputs/bundle/release/app-release.aab
```

- App ID `org.lilistudio.imnewtocasino`, landscape only (`sensorLandscape`), system bars hidden (MainActivity).
- Signing: `mobile/android/keystore.properties` (storeFile, storePassword, keyAlias, keyPassword) and the upload key `imnewtocasino-upload.jks`, both kept out of git. Google Play App Signing holds the app signing key; this is only the upload key. Losing it means asking Google to reset the upload key.
- Gradle in the cloud workspace: Maven Central answers 429 through the proxy, so `~/.gradle/init.d/mirror.gradle` points it at `https://maven-central.storage-download.googleapis.com/maven2/`.
- Bump `versionCode` in `android/app/build.gradle` for every upload.
- Saves use the web view's localStorage, kept in the app's own data; they go with the app. No cloud save on mobile.
