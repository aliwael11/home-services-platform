import 'package:material_ui/material_ui.dart';

import '../theme/app_colors.dart';

/// Logo + "AL TAMAYOZ" wordmark, used at the top of the auth screens (M2, M3).
class BrandHeader extends StatelessWidget {
  const BrandHeader({super.key, this.onBack});

  final VoidCallback? onBack;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 56,
      child: Stack(
        alignment: Alignment.center,
        children: [
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  color: AppColors.primary,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Icon(
                  Icons.verified_user_outlined,
                  color: Colors.white,
                  size: 20,
                ),
              ),
              const SizedBox(width: 10),
              // One line, shrunk to fit with Larger Text (TP-64).
              Flexible(
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Text(
                    'AL TAMAYOZ',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                      letterSpacing: 0.5,
                    ),
                  ),
                ),
              ),
            ],
          ),
          if (onBack != null)
            Align(
              alignment: AlignmentDirectional.centerStart,
              child: IconButton.outlined(
                onPressed: onBack,
                icon: const BackButtonIcon(),
                style: IconButton.styleFrom(
                  side: const BorderSide(color: AppColors.border),
                  backgroundColor: AppColors.surface,
                ),
              ),
            ),
        ],
      ),
    );
  }
}
