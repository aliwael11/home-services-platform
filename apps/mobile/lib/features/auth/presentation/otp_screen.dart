import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/brand_header.dart';
import '../../../core/widgets/error_messages.dart';
import '../../../core/widgets/latin_digits_formatter.dart';
import '../../../l10n/gen/app_localizations.dart';
import '../application/auth_controller.dart';
import '../data/auth_repository.dart';
import '../domain/saudi_phone.dart';

const _codeLength = 6;
const _resendCooldown = Duration(seconds: 60);

/// M3 · US-01: enter the 6-digit code. After success the router decides where to go
/// (complete profile for new users, home otherwise).
class OtpScreen extends ConsumerStatefulWidget {
  const OtpScreen({super.key, required this.phone});

  /// Local form, e.g. "0551234567".
  final String phone;

  @override
  ConsumerState<OtpScreen> createState() => _OtpScreenState();
}

class _OtpScreenState extends ConsumerState<OtpScreen> {
  final _code = TextEditingController();
  final _focus = FocusNode();
  Timer? _timer;
  Duration _resendIn = _resendCooldown;
  String? _error;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _startCountdown(_resendCooldown);
    _code.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _timer?.cancel();
    _code.dispose();
    _focus.dispose();
    super.dispose();
  }

  void _startCountdown(Duration from) {
    _timer?.cancel();
    setState(() => _resendIn = from);
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (_resendIn.inSeconds <= 1) {
        t.cancel();
        setState(() => _resendIn = Duration.zero);
      } else {
        setState(() => _resendIn -= const Duration(seconds: 1));
      }
    });
  }

  Future<void> _verify() async {
    if (_code.text.length != _codeLength || _busy) return;
    final l10n = AppLocalizations.of(context);
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final result = await ref
          .read(authRepositoryProvider)
          .verifyOtp(widget.phone, _code.text);
      ref.read(authControllerProvider.notifier).loggedIn(result.user);
    } catch (e) {
      _code.clear();
      if (mounted) setState(() => _error = errorMessage(l10n, e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _resend() async {
    final l10n = AppLocalizations.of(context);
    setState(() => _error = null);
    try {
      await ref.read(authRepositoryProvider).requestOtp(widget.phone);
      _startCountdown(_resendCooldown);
    } on ApiException catch (e) {
      if (e.retryAfter != null) _startCountdown(e.retryAfter!);
      setState(() => _error = errorMessage(l10n, e));
    }
  }

  String get _countdownText {
    final s = _resendIn.inSeconds;
    return '${s ~/ 60}:${(s % 60).toString().padLeft(2, '0')}';
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;

    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              BrandHeader(onBack: () => context.pop()),
              const Spacer(),
              Text(
                l10n.otpTitle,
                style: text.headlineMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                l10n.otpSentTo(SaudiPhone.mask(widget.phone)),
                style: text.bodyLarge?.copyWith(color: AppColors.muted),
              ),
              const SizedBox(height: 32),
              _CodeBoxes(
                controller: _code,
                focusNode: _focus,
                hasError: _error != null,
                onCompleted: _verify,
              ),
              if (_error != null) ...[
                const SizedBox(height: 12),
                Text(
                  _error!,
                  key: const Key('otpError'),
                  textAlign: TextAlign.center,
                  style: text.bodyMedium?.copyWith(color: AppColors.error),
                ),
              ],
              const SizedBox(height: 20),
              Center(
                child: _resendIn > Duration.zero
                    ? Text.rich(
                        TextSpan(
                          text: l10n.resendIn(''),
                          style: text.bodyMedium?.copyWith(
                            color: AppColors.muted,
                          ),
                          children: [
                            TextSpan(
                              text: _countdownText,
                              style: const TextStyle(
                                color: AppColors.text,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      )
                    : TextButton(
                        key: const Key('resendButton'),
                        onPressed: _resend,
                        child: Text(l10n.resendCode),
                      ),
              ),
              const SizedBox(height: 20),
              FilledButton(
                key: const Key('confirmButton'),
                onPressed: _code.text.length == _codeLength && !_busy
                    ? _verify
                    : null,
                child: _busy
                    ? const SizedBox.square(
                        dimension: 22,
                        child: CircularProgressIndicator(
                          strokeWidth: 2.5,
                          color: Colors.white,
                        ),
                      )
                    : Text(l10n.confirm),
              ),
              const SizedBox(height: 8),
              TextButton(
                onPressed: () => context.pop(),
                child: Text(l10n.changeNumber),
              ),
              const Spacer(flex: 2),
              Text(
                l10n.otpHelp,
                textAlign: TextAlign.center,
                style: text.bodySmall?.copyWith(color: AppColors.muted),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Six boxes drawn over one invisible text field: one keyboard, paste and
/// iOS/Android SMS code autofill work out of the box.
class _CodeBoxes extends StatelessWidget {
  const _CodeBoxes({
    required this.controller,
    required this.focusNode,
    required this.hasError,
    required this.onCompleted,
  });

  final TextEditingController controller;
  final FocusNode focusNode;
  final bool hasError;
  final VoidCallback onCompleted;

  @override
  Widget build(BuildContext context) {
    final code = controller.text;
    final style = Theme.of(context).textTheme.headlineSmall
        ?.copyWith(fontWeight: FontWeight.w700);
    return Directionality(
      textDirection: TextDirection.ltr,
      child: Stack(
        children: [
          Row(
            children: [
              for (var i = 0; i < _codeLength; i++) ...[
                if (i > 0) const SizedBox(width: 10),
                Expanded(
                  child: AspectRatio(
                    aspectRatio: 0.9,
                    child: Container(
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: AppColors.surface,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: hasError
                              ? AppColors.error
                              : i < code.length
                              ? AppColors.primary
                              : AppColors.border,
                          width: i < code.length ? 1.5 : 1,
                        ),
                      ),
                      child: i < code.length
                          ? Text(code[i], style: style)
                          : const Text(
                              '•',
                              style: TextStyle(color: AppColors.muted),
                            ),
                    ),
                  ),
                ),
              ],
            ],
          ),
          Positioned.fill(
            child: Opacity(
              opacity: 0,
              child: TextField(
                key: const Key('otpField'),
                controller: controller,
                focusNode: focusNode,
                autofocus: true,
                keyboardType: TextInputType.number,
                autofillHints: const [AutofillHints.oneTimeCode],
                inputFormatters: [
                  const LatinDigitsFormatter(),
                  FilteringTextInputFormatter.digitsOnly,
                  LengthLimitingTextInputFormatter(_codeLength),
                ],
                showCursor: false,
                enableInteractiveSelection: false,
                onChanged: (v) {
                  if (v.length == _codeLength) onCompleted();
                },
              ),
            ),
          ),
        ],
      ),
    );
  }
}
