SPLENDOR PRO SMART DASHBOARD - FRESH START V1

Files:
- index.html: dashboard structure
- style.css: landscape-only layout and responsive landscape sizing
- app.js: clock, GPS speed, estimated gear, music file player, navigation shortcut
- splendor-pro-logo.webp: user's supplied original logo, displayed at exactly 182 x 74 CSS pixels
- manifest.webmanifest: installable web app metadata, landscape orientation
- sw.js: offline cache

Deploy: upload the contents of this folder to the root of a GitHub Pages repository (main branch / root).

Important:
- This first fresh-start build is a layout and interaction foundation, not a finished vehicle-grade instrument cluster.
- GPS speed requires location permission and a browser/device that provides speed data.
- Weather, phone, Bluetooth and equalizer controls are visual placeholders in this first build; native APK integration will be developed separately.
- Landscape is the supported orientation. Portrait shows a rotate-device prompt.


V1.4 GPS improvements:
- GPS speed display with smoothing and weak-signal handling.
- Odometer accumulates plausible GPS distance and saves it in this browser on this device.
- Gear indicator is an estimate based on GPS road speed; it does not read the motorcycle gearbox.
- Odometer starts at 24,560 km on a fresh browser profile unless a saved value already exists.
