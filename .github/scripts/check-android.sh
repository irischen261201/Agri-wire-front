#!/bin/bash
# 在模擬器上檢查：小工具畫面、圖示選單的網址、排程通知真的會跳出來。
set -euo pipefail
APP=tw.agriwire.quote
OUT=android/app/build/outputs/apk
mkdir -p screens
adb install -r $OUT/debug/app-debug.apk
adb install -r $OUT/androidTest/debug/app-debug-androidTest.apk

adb shell am instrument -w $APP.test/androidx.test.runner.AndroidJUnitRunner | tee screens/widget-test.txt
grep -q 'OK (' screens/widget-test.txt
for f in widget-notice widget-quiet; do adb exec-out run-as $APP cat files/$f.png > screens/$f.png; done

adb root && adb wait-for-device
adb shell settings put global auto_time 0
adb shell setprop persist.sys.timezone Asia/Taipei
adb shell cmd alarm set-timezone Asia/Taipei || true
adb shell "date 122618502026.00"
adb shell pm grant $APP android.permission.POST_NOTIFICATIONS
adb shell am start -W -a android.intent.action.VIEW -d agriwire://reminder $APP
sleep 12
adb exec-out screencap -p > screens/app-reminder.png

PID=$(adb shell pidof $APP | tr -d '\r')
adb forward tcp:9222 localabstract:webview_devtools_remote_$PID
node .github/scripts/enable-reminder.mjs
sleep 3
adb exec-out screencap -p > screens/app-on.png
adb shell dumpsys appwidget | grep -A3 "$APP" | head -20 || true

# App 關到背景，時間跳過 19:00，通知應該跳出來
adb shell input keyevent KEYCODE_HOME
sleep 2
adb shell "date 122619102026.00"
for _ in $(seq 1 60); do
  if adb shell dumpsys notification --noredact | grep -q '再 1 天就要報價'; then FOUND=1; break; fi
  sleep 5
done
adb shell cmd statusbar expand-notifications
sleep 2
adb exec-out screencap -p > screens/notification.png
[ "${FOUND:-}" = 1 ] || { adb shell dumpsys alarm | grep -B2 -A8 $APP | head -60; adb logcat -d | grep -iE 'capacitor|LocalNotif' | tail -40; exit 1; }
echo '通知有跳出來'
