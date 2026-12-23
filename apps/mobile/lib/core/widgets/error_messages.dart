import '../../l10n/gen/app_localizations.dart';
import '../network/api_exception.dart';

/// Turns an [ApiException] into a message for the user, chosen by its stable code.
String errorMessage(AppLocalizations l10n, Object error) {
  if (error is! ApiException) return l10n.errorUnknown;
  final wait = error.retryAfter;
  return switch (error.code) {
    'AUTH_INVALID_OTP' => l10n.errorInvalidOtp,
    'AUTH_ACCOUNT_LOCKED' => l10n.errorLocked(
      ((wait?.inSeconds ?? 900) / 60).ceil(),
    ),
    'RATE_LIMITED' => l10n.errorRateLimited(wait?.inSeconds ?? 60),
    'ORDER_SLOT_UNAVAILABLE' => l10n.errorSlotUnavailable,
    'ORDER_TOO_MANY_NEW' => l10n.errorTooManyNewOrders,
    'SERVICE_UNAVAILABLE' || 'NOT_FOUND' => l10n.errorServiceUnavailable,
    'CITY_UNAVAILABLE' => l10n.errorCityUnavailable,
    // Customers can only cancel, so a refused status change means exactly that.
    'ORDER_INVALID_TRANSITION' => l10n.errorCannotCancel,
    'ORDER_ALREADY_RATED' => l10n.errorAlreadyRated,
    'ORDER_NOT_COMPLETED' => l10n.errorNotCompleted,
    'ACCOUNT_HAS_OPEN_ORDERS' => l10n.errorAccountHasOpenOrders,
    ApiException.networkError => l10n.errorNetwork,
    _ => l10n.errorUnknown,
  };
}
