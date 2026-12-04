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

## Push notifications on the simulator (demo)

Real pushes need an Apple Developer account and Firebase (`PUSH_PROVIDER=fcm` on the API), so
the demo sends a notification straight to the simulator instead. On the simulator the app
registers a stand-in token (`sim-…`) after 5 seconds, because the simulator gets no APNs token
without a developer team. The stand-in is compiled only for the simulator, so a real phone never
uses it.

1. Run the app on a booted simulator, log in as a customer, and tap **Allow** when iOS asks
   about notifications.
2. Copy an order id of that customer (for example from the dashboard's order page) into
   [`tool/push-demo.json`](tool/push-demo.json) instead of `REPLACE-WITH-AN-ORDER-ID`.
3. Send the app to the background (Home), then send the notification:

   ```bash
   xcrun simctl push booted com.altamayoz.altamayozApp tool/push-demo.json
   ```

4. **Tap the banner while it is still showing** (within a few seconds). The app opens on that
   order. Tapping the same notification later in the Notification Center list does not open the
   app on the simulator, so send it again instead.
