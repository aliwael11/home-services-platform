# AL TAMAYOZ — Customer App (Flutter)

Scaffolded with Flutter 3.50 (stable):
`flutter create --org com.altamayoz --project-name altamayoz_app --platforms ios,android .`

```bash
cd apps/mobile
flutter pub get
flutter run          # on a simulator or device
flutter analyze && flutter test
```

Planned structure (feature-first):

```
lib/
├── core/          # theme (design tokens), router, http client, l10n
├── features/
│   ├── auth/      # login, OTP
│   ├── catalog/   # home, service details
│   ├── booking/   # booking flow, payment, success
│   ├── orders/    # my orders, tracking, rating
│   └── account/
└── main.dart
```

The API client is generated from [`docs/02-design/api/openapi.yaml`](../../docs/02-design/api/openapi.yaml).
