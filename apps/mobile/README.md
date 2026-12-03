# AL TAMAYOZ — Customer App (Flutter)

> Not scaffolded yet: requires the Flutter SDK (stable).

Create the project in this folder:

```bash
cd apps/mobile
flutter create --org com.altamayoz --project-name altamayoz_app --platforms ios,android .
flutter test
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
