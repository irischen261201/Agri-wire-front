#!/bin/bash
# 在 iPhone 模擬器打開 App，確認能啟動、小工具有包進去、agriwire:// 會換到指定畫面。
set -euo pipefail
APP=ios/App/build/Build/Products/Debug-iphonesimulator/App.app
mkdir -p screens
test -d $APP/PlugIns/QuoteWidget.appex
DEVICE=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
print(next(d['udid'] for r,ds in sorted(json.load(sys.stdin)['devices'].items(),reverse=True) if 'iOS' in r for d in ds if d['name'].startswith('iPhone')))")
xcrun simctl boot "$DEVICE"
xcrun simctl bootstatus "$DEVICE"
xcrun simctl install "$DEVICE" $APP
xcrun simctl launch "$DEVICE" tw.agriwire.quote
sleep 15
xcrun simctl io "$DEVICE" screenshot screens/ios-app.png
xcrun simctl openurl "$DEVICE" agriwire://reminder
sleep 8
xcrun simctl io "$DEVICE" screenshot screens/ios-reminder.png
xcrun simctl listapps "$DEVICE" | grep -A2 tw.agriwire.quote | head
