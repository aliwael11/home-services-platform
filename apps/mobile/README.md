# AL TAMAYOZ — Customer App (Flutter)

Scaffolded with Flutter 3.50 (stable):
`flutter create --org com.altamayoz --project-name altamayoz_app --platforms ios,android .`

```bash
cd apps/mobile
flutter pub get
flutter run          # on a simulator or device
flutter analyze && flutter test
```

Architecture: [ADR-0006](../../docs/adr/0006-mobile-app-architecture.md) (Riverpod, go_router, dio, secure storage, gen-l10n).

```
lib/
├── core/          # config, network (ApiClient, token refresh), storage, theme, router
├── l10n/          # app_ar.arb, app_en.arb (code generated into l10n/gen on pub get)
└── features/
    ├── auth/      # login, OTP
    ├── catalog/   # home, service details
    ├── booking/   # booking flow, payment, success
    ├── orders/    # my orders, tracking, rating
    └── account/
```

Point the app at another API with `flutter run --dart-define=API_BASE_URL=https://…/api/v1`.

API contract: [`docs/02-design/api/openapi.yaml`](../../docs/02-design/api/openapi.yaml).
