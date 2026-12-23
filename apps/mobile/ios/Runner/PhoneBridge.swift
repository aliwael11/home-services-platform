import Flutter
import UIKit

/// US-29: the native side of the `altamayoz/phone` channel. `dial` asks iOS to call the
/// number (iOS shows its own confirmation first) and answers whether it could.
enum PhoneBridge {
  static func register(with registrar: FlutterPluginRegistrar) {
    let channel = FlutterMethodChannel(name: "altamayoz/phone", binaryMessenger: registrar.messenger())
    channel.setMethodCallHandler { call, result in
      guard call.method == "dial" else { return result(FlutterMethodNotImplemented) }
      guard let number = call.arguments as? String, let url = URL(string: "tel:\(number)") else {
        return result(false)
      }
      UIApplication.shared.open(url) { result($0) }
    }
  }
}
