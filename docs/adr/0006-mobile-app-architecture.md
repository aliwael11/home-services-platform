# ADR-0006: Mobile app architecture (Flutter)

- **Status:** Accepted
- **Date:** 2026-12-03

## Context
The customer app ([ADR-0002](0002-technology-stack.md)) is Arabic-first (RTL) with English support. It talks to the API with short-lived access tokens and rotating refresh tokens ([ADR-0004](0004-authentication.md)). We need to decide on state management, navigation, networking, secure storage, localization and folder structure before building screens, so every feature is built the same way.

## Decision

| Concern | Choice | Notes |
|---|---|---|
| Widgets | `material_ui` | Flutter 3.47+ moved Material out of the framework into this package; `package:flutter/material.dart` is deprecated. |
| State management | **Riverpod 3** (`Notifier` / `AsyncNotifier`) | Compile-time safe dependency injection; easy to override providers in tests; no `BuildContext` needed in business logic. |
| Navigation | **go_router** | Declarative routes and a single `redirect` that reacts to the auth state (logged out → login, no name yet → complete profile). |
| HTTP | **dio** + interceptors | One `AuthInterceptor` adds the bearer token and, on `AUTH_TOKEN_EXPIRED`, refreshes once and retries. It is a `QueuedInterceptor`, so parallel requests trigger only one refresh. |
| Token storage | **flutter_secure_storage** | Keychain (iOS) / Keystore (Android), as required by NFR-SEC-02. Never `SharedPreferences`. |
| Errors | `ApiException` built from RFC 9457 Problem Details | UI decides what to show by the stable `code`, never by parsing English text. |
| Localization | `gen-l10n` with ARB files (`ar`, `en`) | Arabic is the default locale; layout direction follows the locale automatically. |
| Font | IBM Plex Sans Arabic via `google_fonts` | Fetched at runtime and cached. To be bundled as an asset before release (offline first launch). |
| Config | `--dart-define=API_BASE_URL=…` | Default `http://localhost:3000/api/v1` for the iOS simulator. |

### Folder structure (feature-first)

```
lib/
├── main.dart, app.dart
├── core/              # shared, feature-independent
│   ├── config/        # API base URL
│   ├── network/       # ApiClient, AuthInterceptor, ApiException
│   ├── storage/       # TokenStorage (secure storage)
│   ├── theme/         # design tokens → ThemeData
│   └── router/        # go_router + auth redirect
├── l10n/              # app_ar.arb, app_en.arb (+ generated code)
└── features/<feature>/
    ├── data/          # repositories: API calls, JSON → models
    ├── domain/        # models and pure rules (no Flutter imports)
    ├── application/   # Riverpod notifiers (state + use cases)
    └── presentation/  # screens and widgets
```

Dependencies point inward, like the API ([architecture §3.1](../02-design/architecture.md)): presentation → application → data/domain. Widgets never call `dio` directly.

## Alternatives considered

| Option | Why not |
|---|---|
| BLoC | Solid and popular, but more boilerplate (events, states, blocs) for the same result at this size. |
| Provider | Riverpod is its successor by the same author, without the `BuildContext` dependency. |
| `http` package | No interceptors; token refresh and retries would be hand-written per call. |
| Generated API client from OpenAPI now | Planned (architecture §5). With 6 auth endpoints, hand-written repositories are simpler for Sprint 1; revisit when the catalog and orders endpoints arrive. |

## Consequences
- ✅ Every feature has the same shape; tests override providers (fake repositories, in-memory token storage).
- ✅ Token refresh is in one place and invisible to screens.
- ⚠️ First launch needs network for the font until it is bundled.
- 🔁 Revisit the API client generation in Sprint 2.
