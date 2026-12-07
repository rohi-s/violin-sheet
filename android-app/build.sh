#!/usr/bin/env bash
# Build the Violin Sheet Android shell with plain SDK tools (no Gradle, offline):
# aapt2 → javac → d8 → zipalign → apksigner (debug key). Output: build/violin-sheet.apk
# Install: adb install -r android-app/build/violin-sheet.apk
set -euo pipefail
SDK="${ANDROID_HOME:-$HOME/android-sdk}"
BT="$SDK/build-tools/34.0.0"
JAR="$SDK/platforms/android-34/android.jar"
# d8 from build-tools 34 crashes on newer JDKs (seen with 25); prefer a JDK 21 if there is one.
JDK21="$(ls -d "$HOME"/jdk/jdk-21* 2>/dev/null | head -1 || true)"
if [ -n "$JDK21" ]; then export JAVA_HOME="$JDK21"; export PATH="$JDK21/bin:$PATH"; fi
cd "$(dirname "$0")"
VERSION_CODE="${VERSION_CODE:-$(date +%y%m%d%H)}"
# The hub's address: APP_URL, else `appUrl` in ../hub.config.json (not committed); res/ only has a placeholder.
APP_URL="${APP_URL:-$(node -e 'try { process.stdout.write(JSON.parse(require("fs").readFileSync("../hub.config.json", "utf8")).appUrl || "") } catch {}')}"
[ -n "$APP_URL" ] || { echo "Set APP_URL or \"appUrl\" in hub.config.json (the hub's https address)" >&2; exit 1; }
rm -rf build && mkdir -p build/gen build/classes build/dex
cp -r res build/res
sed -i "s|<string name=\"app_url\">[^<]*</string>|<string name=\"app_url\">${APP_URL}</string>|" build/res/values/strings.xml
grep -q "${APP_URL}" build/res/values/strings.xml
"$BT/aapt2" compile --dir build/res -o build/res.zip
"$BT/aapt2" link -o build/app.unaligned.apk -I "$JAR" --manifest AndroidManifest.xml --java build/gen \
  --min-sdk-version 26 --target-sdk-version 34 --version-code "$VERSION_CODE" --version-name "1.0.$VERSION_CODE" build/res.zip
javac --release 11 -nowarn -Xlint:-options -cp "$JAR" -d build/classes $(find src build/gen -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$JAR" --output build/dex $(find build/classes -name '*.class')
(cd build/dex && zip -q -j ../app.unaligned.apk classes.dex)
"$BT/zipalign" -f -p 4 build/app.unaligned.apk build/app.aligned.apk
"$BT/apksigner" sign --ks "$HOME/.android/debug.keystore" --ks-pass pass:android --key-pass pass:android \
  --ks-key-alias androiddebugkey --out build/violin-sheet.apk build/app.aligned.apk
echo "Built android-app/build/violin-sheet.apk (version $VERSION_CODE)"
