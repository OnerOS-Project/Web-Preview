# OnerOS - One OS For Your Devices
### Web Preview v4.1.0

A web-based desktop environment with window management, themed apps, and a modular architecture.

## Features

- **Window Manager** — Open, close, focus, drag, resize, snap, and maximize application windows on 4 workspaces
- **Application Registry** — Centralized app manifests with lazy loading and single-instance support
- **7 Themes** — Modern, Centered, Win95, WinXP, macOS, Ubuntu, OnerOS 2026 — all apps respond dynamically
- **Accent Colors** — User-configurable accent that propagates to every internal app
- **Wallpaper System** — Pictures of OnerOS DE or a solid color background
- **OnerOS DE Layout** — Top panel with search and action center, dock, notifications, lock screen (theme OnerOS 2026)
- **Login and Welcome** — Login screen with an optional demo password, and a welcome window about the preview
- **System Surfaces** — Taskbar, Start Menu, Clock, App Switcher with context menus
- **Responsive** — Works on desktop, tablet, and mobile with fixed taskbar on touch devices
- **Internal Apps** — Settings, Personalization, Tools, DevZone, Linux Mode, MPlayer, WinSync, KDialer

## Architecture

```
src/
├── apps/              # Internal application implementations
├── components/        # Shared UI primitives and SystemAlert
├── core/
│   ├── apps/          # Application Registry (AppManifest, singleInstance, lazy loading)
│   ├── desktop/       # DesktopRuntime, layer system (Background, Window, SystemSurface, Overlay)
│   ├── system/        # Surfaces (Taskbar, StartMenu, Clock, AppSwitcher) + layout types
│   └── windowManager/ # Window primitive, WindowManager (central state), window lifecycle
├── styles/            # Design tokens (CSS vars), globals, themes, responsive rules
└── hooks/             # Shared hooks
```

## Quick Start

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Build

```bash
npm run build
```

Produces an optimized production build in the `build/` folder.

## Test

```bash
npm test                          # unit tests (Jest), in watch mode
npx playwright install chromium   # once, for the browser tests
npm run test:e2e                  # browser tests (Playwright) of a production build
```

Unit tests lie next to the code as `*.test.ts`. The browser tests in `e2e/` cover windows, themes, login, phones and apps.

## Tech Stack

- React 18 + React Router v6
- TypeScript (core modules) + JavaScript (apps)
- FontAwesome icons
- Interact.js (window drag/resize)
- Vite-compatible architecture
- Code splitting with React.lazy for non-critical apps

## License

[GPL-3.0](LICENSE)

## Author

[Klubuntu](https://klubuntu.eu.org/) — OnerOS Project
