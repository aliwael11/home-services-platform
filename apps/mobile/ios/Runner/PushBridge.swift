import Flutter
import UIKit
import UserNotifications

/// US-20: the native side of the `altamayoz/push` channel, with no Firebase SDK (yet).
/// Asks for permission, gets the APNs device token, shows notifications while the app is
/// open, and hands taps to Dart. A tap that launched the app is kept until Dart is ready.
final class PushBridge: NSObject, FlutterPlugin, UNUserNotificationCenterDelegate {
  static let shared = PushBridge()

  private var channel: FlutterMethodChannel?
  private var dartReady = false
  private var pendingTap: [String: String]?
  private var token: String?
  private var tokenWaiters: [FlutterResult] = []

  static func register(with registrar: FlutterPluginRegistrar) {
    let channel = FlutterMethodChannel(name: "altamayoz/push", binaryMessenger: registrar.messenger())
    shared.channel = channel
    registrar.addMethodCallDelegate(shared, channel: channel)
    registrar.addApplicationDelegate(shared)
  }

  func handle(_ call: FlutterMethodCall, result: @escaping FlutterResult) {
    switch call.method {
    case "ready":
      // Dart listens now: give it the tap that opened the app, if any.
      dartReady = true
      result(pendingTap)
      pendingTap = nil
    case "requestPermission":
      UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
        DispatchQueue.main.async {
          if granted { UIApplication.shared.registerForRemoteNotifications() }
          result(granted)
        }
      }
    case "getToken":
      if let token { result(token) } else { tokenWaiters.append(result); simulatorFallback() }
    default:
      result(FlutterMethodNotImplemented)
    }
  }

  // MARK: APNs registration (forwarded by FlutterAppDelegate)

  func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
    let hex = deviceToken.map { String(format: "%02x", $0) }.joined()
    let changed = hex != token
    token = hex
    answerTokenWaiters(hex)
    if changed { channel?.invokeMethod("onToken", arguments: hex) }
  }

  func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
    NSLog("[push] APNs registration failed: \(error.localizedDescription)")
    answerTokenWaiters(nil)
  }

  /// A simulator gets an APNs token only from a build signed by an Apple developer team,
  /// which this project has from Phase 4 on. Until then it registers a stand-in token
  /// (`sim-<device id>`), so the registration path can still be tried end to end.
  /// Notifications to it go nowhere; `xcrun simctl push` shows them instead.
  private func simulatorFallback() {
    #if targetEnvironment(simulator)
    DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in
      guard let self, self.token == nil, !self.tokenWaiters.isEmpty else { return }
      let id = UIDevice.current.identifierForVendor?.uuidString.lowercased() ?? UUID().uuidString.lowercased()
      self.token = "sim-\(id)"
      self.answerTokenWaiters(self.token)
    }
    #endif
  }

  private func answerTokenWaiters(_ value: String?) {
    let waiters = tokenWaiters
    tokenWaiters = []
    waiters.forEach { $0(value) }
  }

  // MARK: UNUserNotificationCenterDelegate

  /// The app is open: still show the banner, and tell Dart so it can refresh the order.
  func userNotificationCenter(
    _ center: UNUserNotificationCenter,
    willPresent notification: UNNotification,
    withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
  ) {
    channel?.invokeMethod("onMessage", arguments: Self.data(notification))
    completionHandler([.banner, .list, .sound])
  }

  func userNotificationCenter(
    _ center: UNUserNotificationCenter,
    didReceive response: UNNotificationResponse,
    withCompletionHandler completionHandler: @escaping () -> Void
  ) {
    let data = Self.data(response.notification)
    if dartReady { channel?.invokeMethod("onTap", arguments: data) } else { pendingTap = data }
    completionHandler()
  }

  /// The custom keys of the payload (FCM puts `data` at the top level), without `aps`.
  private static func data(_ notification: UNNotification) -> [String: String] {
    var data: [String: String] = [:]
    for (key, value) in notification.request.content.userInfo {
      guard let key = key as? String, key != "aps" else { continue }
      data[key] = "\(value)"
    }
    return data
  }
}
