import CoreLocation
import Flutter
import MapKit
import UIKit

/// US-07: Apple's map for picking the location (ADR-0009). Two parts:
/// the view `altamayoz/map`, and the channel `altamayoz/location` for the phone's location
/// and the small preview picture. The pin itself is drawn by Flutter, on top of the center.
final class MapBridge: NSObject, FlutterPlugin, CLLocationManagerDelegate {
  private let locations = CLLocationManager()
  private var waiting: FlutterResult?

  static func register(with registrar: FlutterPluginRegistrar) {
    let bridge = MapBridge()
    bridge.locations.delegate = bridge
    bridge.locations.desiredAccuracy = kCLLocationAccuracyNearestTenMeters
    let channel = FlutterMethodChannel(name: "altamayoz/location", binaryMessenger: registrar.messenger())
    registrar.addMethodCallDelegate(bridge, channel: channel)
    registrar.register(MapViewFactory(messenger: registrar.messenger()), withId: "altamayoz/map")
  }

  func handle(_ call: FlutterMethodCall, result: @escaping FlutterResult) {
    switch call.method {
    case "current":
      // One request at a time: the page's button is disabled meanwhile.
      guard waiting == nil else { return result(FlutterError(code: "unavailable", message: "busy", details: nil)) }
      waiting = result
      askOrLocate()
    case "snapshot":
      snapshot(call.arguments as? [String: Double] ?? [:], result)
    default:
      result(FlutterMethodNotImplemented)
    }
  }

  // MARK: The phone's location, only after the customer asks for it

  private func askOrLocate() {
    switch locations.authorizationStatus {
    case .notDetermined: locations.requestWhenInUseAuthorization()
    case .authorizedWhenInUse, .authorizedAlways: locations.requestLocation()
    default: fail("denied")
    }
  }

  func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
    // Also called at startup, when nobody asked.
    if waiting != nil, manager.authorizationStatus != .notDetermined { askOrLocate() }
  }

  func locationManager(_ manager: CLLocationManager, didUpdateLocations found: [CLLocation]) {
    guard let place = found.last else { return }
    waiting?(place.coordinate.asMap)
    waiting = nil
  }

  func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
    fail((error as? CLError)?.code == .denied ? "denied" : "unavailable")
  }

  private func fail(_ code: String) {
    waiting?(FlutterError(code: code, message: nil, details: nil))
    waiting = nil
  }

  // MARK: Preview picture (PNG), centered on the pin

  private func snapshot(_ args: [String: Double], _ result: @escaping FlutterResult) {
    guard let center = CLLocationCoordinate2D(args), let width = args["width"], let height = args["height"] else {
      return result(FlutterError(code: "bad_args", message: nil, details: nil))
    }
    let options = MKMapSnapshotter.Options()
    options.size = CGSize(width: width, height: height)
    options.region = MKCoordinateRegion(center: center, latitudinalMeters: 300, longitudinalMeters: 300)
    options.traitCollection = UITraitCollection(userInterfaceStyle: .light)
    MKMapSnapshotter(options: options).start { picture, _ in
      result(picture?.image.pngData().map { FlutterStandardTypedData(bytes: $0) })
    }
  }
}

private final class MapViewFactory: NSObject, FlutterPlatformViewFactory {
  private let messenger: FlutterBinaryMessenger

  init(messenger: FlutterBinaryMessenger) { self.messenger = messenger }

  func createArgsCodec() -> FlutterMessageCodec & NSObjectProtocol { FlutterStandardMessageCodec.sharedInstance() }

  func create(withFrame frame: CGRect, viewIdentifier id: Int64, arguments args: Any?) -> FlutterPlatformView {
    MapView(frame: frame, id: id, args: args as? [String: Double] ?? [:], messenger: messenger)
  }
}

private final class MapView: NSObject, FlutterPlatformView {
  private let map: MKMapView
  private let channel: FlutterMethodChannel

  init(frame: CGRect, id: Int64, args: [String: Double], messenger: FlutterBinaryMessenger) {
    map = MKMapView(frame: frame)
    channel = FlutterMethodChannel(name: "altamayoz/map_\(id)", binaryMessenger: messenger)
    super.init()
    // The app has a light theme only, and the pin needs a map that isn't tilted.
    map.overrideUserInterfaceStyle = .light
    map.isPitchEnabled = false
    map.isRotateEnabled = false
    move(args, animated: false)
    channel.setMethodCallHandler { [weak self] call, result in
      guard let self else { return result(nil) }
      switch call.method {
      case "center":
        // The middle of the view, where Flutter draws the pin.
        let middle = CGPoint(x: self.map.bounds.midX, y: self.map.bounds.midY)
        result(self.map.convert(middle, toCoordinateFrom: self.map).asMap)
      case "moveTo":
        self.move(call.arguments as? [String: Double] ?? [:], animated: true)
        result(nil)
      default:
        result(FlutterMethodNotImplemented)
      }
    }
  }

  func view() -> UIView { map }

  private func move(_ args: [String: Double], animated: Bool) {
    guard let center = CLLocationCoordinate2D(args) else { return }
    let meters = args["meters"] ?? 500
    map.setRegion(
      MKCoordinateRegion(center: center, latitudinalMeters: meters, longitudinalMeters: meters), animated: animated)
  }
}

extension CLLocationCoordinate2D {
  fileprivate init?(_ args: [String: Double]) {
    guard let latitude = args["latitude"], let longitude = args["longitude"] else { return nil }
    self.init(latitude: latitude, longitude: longitude)
  }

  fileprivate var asMap: [String: Double] { ["latitude": latitude, "longitude": longitude] }
}
