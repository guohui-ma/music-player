#!/bin/bash
set -e

APP_NAME="MusicBridge"
APP_DIR="${APP_NAME}.app"
CONTENTS_DIR="${APP_DIR}/Contents"
MACOS_DIR="${CONTENTS_DIR}/MacOS"
RESOURCES_DIR="${CONTENTS_DIR}/Resources"

rm -rf "${APP_DIR}"
mkdir -p "${MACOS_DIR}" "${RESOURCES_DIR}"

mkdir -p /tmp/swift-module-cache

swiftc \
  -O \
  -target arm64-apple-macosx13.0 \
  -module-cache-path /tmp/swift-module-cache \
  -framework Cocoa \
  -framework WebKit \
  -framework AVFoundation \
  -framework CoreMedia \
  -framework Accelerate \
  -framework NetFS \
  -framework Security \
  Sources/SourceManager.swift \
  Sources/MusicScanner.swift \
  Sources/AudioEngine.swift \
  Sources/main.swift \
  -o "${MACOS_DIR}/${APP_NAME}"

cp Resources/index.html "${RESOURCES_DIR}/"
cp Resources/styles.css "${RESOURCES_DIR}/"
cp Resources/app.js "${RESOURCES_DIR}/"
cp Resources/AppIcon.icns "${RESOURCES_DIR}/"

cat > "${CONTENTS_DIR}/Info.plist" <<'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleExecutable</key>
  <string>MusicBridge</string>
  <key>CFBundleIconFile</key>
  <string>AppIcon</string>
  <key>CFBundleIdentifier</key>
  <string>com.local.musicbridge</string>
  <key>CFBundleName</key>
  <string>Music Bridge</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleShortVersionString</key>
  <string>1.0</string>
  <key>LSMinimumSystemVersion</key>
  <string>13.0</string>
  <key>NSHighResolutionCapable</key>
  <true/>
</dict>
</plist>
EOF

echo "Built ${APP_DIR} successfully."
