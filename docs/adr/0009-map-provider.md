# ADR-0009: Apple MapKit for picking the location

- **Status:** Accepted
- **Date:** 2026-12-23

## Context
US-07 lets a customer drop a pin on a map while booking. The API and the dashboard already store and show the coordinates; only the app is missing.

The Product Owner wants no paid accounts for now, and Android comes later ([#147](https://github.com/aliwael11/home-services-platform/issues/147)). Checked on 2026-12-23:

| Option | Cost and accounts | New package | Android | Notes |
|---|---|---|---|---|
| **Apple MapKit** | No key and no billing account. Publishing any iPhone app needs the Apple Developer Program anyway | None: part of iOS | No | Tried on Abha and Al-Namas: Arabic labels, streets and shops |
| **OpenStreetMap** with `flutter_map` | Free. The [public tiles](https://operations.osmfoundation.org/policies/tiles/) have no guarantee, and a commercial app can lose access at any point. [OpenFreeMap](https://openfreemap.org/) allows commercial use, also without a guarantee | `flutter_map`, plus one for the phone's location | Yes | Shows more side streets in Abha than Apple |
| **Google Maps** | [Billing must be enabled](https://developers.google.com/maps/documentation/ios-sdk/usage-and-billing) on the project, with an API key | `google_maps_flutter`, plus one for the phone's location | Yes | Against "no paid accounts" |

## Decision
- **MapKit**, through our own Swift code in the iPhone app, the same way as notifications (`PushBridge.swift`). The phone's location comes from iOS too (Core Location). No package is added.
- The Flutter side talks to a small `MapPicker` interface. Nothing else in the app knows which map is behind it.
- On a platform without a map, the button is hidden and booking works with the typed address.
- The dashboard keeps its link to Google Maps. It is a plain link and needs no key.

## Consequences
- No cost, no key to protect, and nothing to download.
- **Android needs a second map** behind the same interface. That work belongs to #147, which grows because of this decision.
- We maintain the Swift code ourselves, and widget tests can't reach it. They use a fake `MapPicker`; the real map is checked by hand on the simulator.
- Apple receives the map area the customer looks at. The privacy policy must say so.
- Some small streets are missing on Apple's map. The customer can still place the pin anywhere, and the typed address stays required.
