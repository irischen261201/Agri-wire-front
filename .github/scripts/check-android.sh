#!/bin/bash
# 在模擬器上檢查：小工具畫面、報價單 PDF、圖示選單的網址、排程通知真的會跳出來、懸浮工具離開 App 後出現。
set -euo pipefail
APP=tw.agriwire.quote
OUT=android/app/build/outputs/apk
mkdir -p screens
adb install -r $OUT/debug/app-debug.apk
adb install -r $OUT/androidTest/debug/app-debug-androidTest.apk

adb shell am instrument -w $APP.test/androidx.test.runner.AndroidJUnitRunner | tee screens/widget-test.txt
grep -q 'OK (' screens/widget-test.txt
for f in widget-notice widget-quiet panel; do adb exec-out run-as $APP cat files/$f.png > screens/$f.png; done

adb root && adb wait-for-device
adb shell settings put global auto_time 0
adb shell setprop persist.sys.timezone Asia/Taipei
adb shell cmd alarm set-timezone Asia/Taipei || true
adb shell "date 122618502026.00"
adb shell pm grant $APP android.permission.POST_NOTIFICATIONS
adb shell appops set $APP SYSTEM_ALERT_WINDOW allow
adb shell am start -W -a android.intent.action.VIEW -d agriwire://reminder $APP
sleep 12
adb exec-out screencap -p > screens/app-reminder.png

PID=$(adb shell pidof $APP | tr -d '\r')
adb forward tcp:9222 localabstract:webview_devtools_remote_$PID
node .github/scripts/enable-reminder.mjs
sleep 3
# 「放到桌面」會跳出系統的確認畫面，看過就關掉
adb exec-out screencap -p > screens/widget-pin.png
adb shell dumpsys activity activities | grep -i 'ResumedActivity' | grep -i 'AddItem' || { adb shell dumpsys activity activities | grep -i 'ResumedActivity'; exit 1; }
adb shell input keyevent KEYCODE_BACK
sleep 2
adb exec-out screencap -p > screens/app-on.png
adb shell dumpsys appwidget | grep -A3 "$APP" | head -20 || true

# 報價單：PDF 要能存到手機，也要能叫出分享選單
node .github/scripts/make-quotation.mjs save
adb shell ls /sdcard/Documents/ | tr -d '\r' | grep 報價單
adb pull /sdcard/Documents/ screens/documents >/dev/null
[ "$(head -c 5 screens/documents/*.pdf)" = '%PDF-' ]
adb exec-out screencap -p > screens/quotation.png
node .github/scripts/make-quotation.mjs share
sleep 4
adb exec-out screencap -p > screens/quotation-share.png
adb shell dumpsys activity activities | grep -iE 'topResumedActivity|ResumedActivity' | grep -iE 'chooser|resolver|intentresolver' || { adb logcat -d | grep -iE 'capacitor|AndroidRuntime' | tail -30; exit 1; }
adb shell input keyevent KEYCODE_BACK
sleep 2

# 懸浮工具：App 在前面時不出現，回到桌面後出現，點開是計算機
window() { adb shell dumpsys window windows | tr -d '\r' | grep -A25 "Window{.* $1}" | grep -oE ' frame=\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]' | head -1 | grep -oE '[0-9]+' | tr '\n' ' ' || true; }
[ -z "$(window agriwire-bubble)" ] || { echo '懸浮圖示不該在 App 裡出現'; exit 1; }
adb shell input keyevent KEYCODE_HOME
sleep 3
adb exec-out screencap -p > screens/bubble.png
read -r X1 Y1 X2 Y2 <<< "$(window agriwire-bubble)"
[ -n "${Y2:-}" ] || { adb shell dumpsys window windows | grep -i "Window{" ; adb logcat -d | grep -E 'FloatingService|AndroidRuntime' | tail -30; exit 1; }
adb shell input swipe $(((X1 + X2) / 2)) $(((Y1 + Y2) / 2)) $(((X2 - X1) / 2)) $((Y1 + 60)) 400
sleep 1
read -r X1 Y1 X2 Y2 <<< "$(window agriwire-bubble)"
[ "$X1" = 0 ] || { echo "拖動後沒有靠邊：$X1"; exit 1; }
adb shell input tap $(((X1 + X2) / 2)) $(((Y1 + Y2) / 2))
sleep 2
adb exec-out screencap -p > screens/bubble-panel.png
read -r X1 Y1 X2 Y2 <<< "$(window agriwire-panel)"
[ -n "${Y2:-}" ] || { echo '點圖示沒有打開計算機'; exit 1; }
# 點面板外面會收起來
adb shell input tap $((X1 / 2)) $(((Y1 + Y2) / 2))
sleep 1
[ -z "$(window agriwire-panel)" ] || { echo '點外面沒有收起計算機'; exit 1; }
# 從最近使用的 App 滑掉之後，圖示要還在
TASK=$(adb shell am stack list | tr -d '\r' | grep -B9 "$APP/" | grep -oE 'RootTask id=[0-9]+' | tail -1 | grep -oE '[0-9]+')
adb shell am stack remove "$TASK"
sleep 3
adb shell am stack list | grep "$APP/" && { echo 'App 沒有真的從最近使用移除'; exit 1; }
[ -n "$(window agriwire-bubble)" ] || { echo '收起面板或關掉 App 後圖示不見了'; exit 1; }
echo '懸浮工具正常'

# 時間跳過 19:00，通知應該跳出來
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
