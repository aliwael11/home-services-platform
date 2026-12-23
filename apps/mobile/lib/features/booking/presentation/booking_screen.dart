import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/theme/app_colors.dart';
import '../../../l10n/gen/app_localizations.dart';
import '../../catalog/application/catalog_providers.dart';
import '../../catalog/domain/catalog.dart';
import '../../catalog/presentation/catalog_widgets.dart';
import '../../catalog/presentation/load_error.dart';
import '../application/booking_controller.dart';
import '../domain/booking.dart';
import 'booking_widgets.dart';
import 'pin_field.dart';

/// M6 · US-06: city, district, address, date (15 days), time slot and notes.
class BookingScreen extends ConsumerStatefulWidget {
  const BookingScreen({
    super.key,
    required this.serviceId,
    required this.optionId,
  });

  final String serviceId;
  final String? optionId;

  @override
  ConsumerState<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends ConsumerState<BookingScreen> {
  final _district = TextEditingController();
  final _details = TextEditingController();
  final _notes = TextEditingController();
  bool _showErrors = false;

  BookingController get _controller =>
      ref.read(bookingControllerProvider.notifier);

  @override
  void initState() {
    super.initState();
    // Start (or resume) the draft once the service is loaded.
    ref.listenManual(serviceProvider(widget.serviceId), (_, next) {
      final service = next.value;
      final option = service?.options
          .where((o) => o.id == widget.optionId)
          .firstOrNull;
      if (service == null || option == null) return;
      // Riverpod forbids changing providers while widgets build (this can fire from
      // initState), so start the draft right after.
      Future.microtask(() {
        if (!mounted) return;
        _controller.start(service, option);
        final draft = ref.read(bookingControllerProvider)!;
        _district.text = draft.district;
        _details.text = draft.details;
        _notes.text = draft.notes;
      });
    }, fireImmediately: true);
  }

  @override
  void dispose() {
    _district.dispose();
    _details.dispose();
    _notes.dispose();
    super.dispose();
  }

  void _continue(BookingDraft draft) {
    if (validateDraft(draft).isNotEmpty) {
      setState(() => _showErrors = true);
      return;
    }
    context.push('/services/${widget.serviceId}/book/review');
  }

  /// After a login redirect there is nothing to pop: go back to the service instead.
  void _back() => context.canPop()
      ? context.pop()
      : context.go('/services/${widget.serviceId}');

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final service = ref.watch(serviceProvider(widget.serviceId));
    final draft = ref.watch(bookingControllerProvider);
    final ready = draft != null && draft.option.id == widget.optionId;

    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.bookingTitle),
        leading: BackButton(onPressed: _back),
      ),
      body: switch ((service, ready)) {
        (AsyncError(:final error), _) => Center(
          child: LoadError(
            error: error,
            onRetry: () => ref.invalidate(serviceProvider(widget.serviceId)),
          ),
        ),
        (AsyncData(), false) => Center(
          child: Text(l10n.errorServiceUnavailable),
        ),
        (_, true) => _form(context, draft!),
        _ => const Center(child: CircularProgressIndicator()),
      },
      bottomNavigationBar: ready
          ? BottomAction(
              buttonKey: const Key('continueBookingButton'),
              label: l10n.continueAction,
              onPressed: () => _continue(draft),
            )
          : null,
    );
  }

  Widget _form(BuildContext context, BookingDraft draft) {
    final l10n = AppLocalizations.of(context);
    final problems = _showErrors ? validateDraft(draft) : <DraftProblem>{};

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        const StepIndicator(current: 1),
        const SizedBox(height: 16),
        _ServiceSummary(service: draft.service, option: draft.option),
        const SizedBox(height: 16),
        BookingCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _SectionTitle(l10n.locationTitle),
              _CityField(
                selected: draft.city,
                error: problems.contains(DraftProblem.city)
                    ? l10n.errorChooseCity
                    : null,
                onChanged: (c) =>
                    _controller.update((d) => d.copyWith(city: c)),
              ),
              const SizedBox(height: 12),
              TextField(
                key: const Key('districtField'),
                controller: _district,
                textInputAction: TextInputAction.next,
                onChanged: (v) =>
                    _controller.update((d) => d.copyWith(district: v)),
                decoration: InputDecoration(
                  labelText: l10n.districtLabel,
                  hintText: l10n.districtHint,
                  errorText: problems.contains(DraftProblem.district)
                      ? l10n.errorDistrict
                      : null,
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                key: const Key('addressDetailsField'),
                controller: _details,
                maxLength: 500,
                onChanged: (v) =>
                    _controller.update((d) => d.copyWith(details: v)),
                decoration: InputDecoration(
                  labelText: l10n.addressDetailsLabel,
                  hintText: l10n.addressDetailsHint,
                  counterText: '',
                ),
              ),
              PinField(
                draft: draft,
                onChange: () async {
                  final pin = await context.push<GeoPoint>(
                    '/services/${widget.serviceId}/book/map',
                  );
                  if (pin != null) {
                    _controller.update((d) => d.copyWith(pin: pin));
                  }
                },
                onRemove: () =>
                    _controller.update((d) => d.copyWith(pin: null)),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        BookingCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _SectionTitle(l10n.dateTimeTitle),
              _DatePicker(
                selected: draft.date,
                onSelected: (date) => _controller.update(
                  // Availability differs per day, so the time is chosen again.
                  (d) => d.copyWith(date: date, time: null),
                ),
              ),
              const SizedBox(height: 12),
              if (draft.date != null)
                _SlotGrid(
                  date: draft.date!,
                  selected: draft.time,
                  onSelected: (t) =>
                      _controller.update((d) => d.copyWith(time: t)),
                ),
              if (problems.contains(DraftProblem.date) ||
                  problems.contains(DraftProblem.time))
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Text(
                    l10n.errorChooseDateTime,
                    key: const Key('dateTimeError'),
                    style: const TextStyle(color: AppColors.error),
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        TextField(
          key: const Key('notesField'),
          controller: _notes,
          maxLines: 3,
          maxLength: 1000,
          onChanged: (v) => _controller.update((d) => d.copyWith(notes: v)),
          decoration: InputDecoration(
            labelText: l10n.notesLabel,
            alignLabelWithHint: true,
            filled: true,
            fillColor: AppColors.surface,
          ),
        ),
      ],
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle(this.text);
  final String text;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 12),
    child: Text(
      text,
      style: Theme.of(context).textTheme.titleMedium
          ?.copyWith(fontWeight: FontWeight.w700),
    ),
  );
}

class _ServiceSummary extends StatelessWidget {
  const _ServiceSummary({required this.service, required this.option});

  final CatalogService service;
  final ServiceOption option;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = Theme.of(context).textTheme;
    final lang = Localizations.localeOf(context).languageCode;
    return BookingCard(
      child: Row(
        children: [
          ServiceIcon(name: service.icon),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  service.name.of(lang),
                  style: text.titleSmall?.copyWith(fontWeight: FontWeight.w700),
                ),
                Text(
                  option.label.of(lang),
                  style: text.bodySmall?.copyWith(color: AppColors.muted),
                ),
              ],
            ),
          ),
          Text(
            priceLabel(l10n, option.price),
            style: text.titleSmall?.copyWith(
              color: AppColors.primary,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}

class _CityField extends ConsumerWidget {
  const _CityField({
    required this.selected,
    required this.onChanged,
    this.error,
  });

  final City? selected;
  final ValueChanged<City?> onChanged;
  final String? error;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final lang = Localizations.localeOf(context).languageCode;
    final cities = ref.watch(citiesProvider);

    return cities.when(
      loading: () => const LinearProgressIndicator(),
      error: (e, _) =>
          LoadError(error: e, onRetry: () => ref.invalidate(citiesProvider)),
      data: (list) => DropdownButtonFormField<String>(
        key: const Key('cityField'),
        initialValue: selected?.id,
        isExpanded: true,
        decoration: InputDecoration(
          labelText: l10n.cityLabel,
          hintText: l10n.cityHint,
          errorText: error,
        ),
        items: [
          for (final c in list)
            DropdownMenuItem(value: c.id, child: Text(c.name.of(lang))),
        ],
        onChanged: (id) => onChanged(list.firstWhere((c) => c.id == id)),
      ),
    );
  }
}

/// Today + 14 days (BR-01), as horizontally scrolling chips.
class _DatePicker extends StatelessWidget {
  const _DatePicker({required this.selected, required this.onSelected});

  final DateTime? selected;
  final ValueChanged<DateTime> onSelected;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final dates = bookableDates();
    final today = dates.first;

    // 68 at normal size; the two lines of text grow with Larger Text (TP-64).
    return SizedBox(
      height: 24 + MediaQuery.textScalerOf(context).scale(44),
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: dates.length,
        separatorBuilder: (_, _) => const SizedBox(width: 8),
        itemBuilder: (context, i) {
          final date = dates[i];
          final isSelected = date == selected;
          final color = isSelected ? Colors.white : AppColors.text;
          return Material(
            key: Key('date-${apiDate(date)}'),
            color: isSelected ? AppColors.primary : AppColors.surface,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
              side: BorderSide(
                color: isSelected ? AppColors.primary : AppColors.border,
              ),
            ),
            child: InkWell(
              borderRadius: BorderRadius.circular(14),
              onTap: () => onSelected(date),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      dayName(context, date, today),
                      style: text.titleSmall?.copyWith(
                        color: color,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    Text(
                      dayMonth(context, date),
                      style: text.bodySmall?.copyWith(
                        color: isSelected ? Colors.white70 : AppColors.muted,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

/// The slots of a day from the API; unavailable ones (BR-02) are disabled.
class _SlotGrid extends ConsumerWidget {
  const _SlotGrid({
    required this.date,
    required this.selected,
    required this.onSelected,
  });

  final DateTime date;
  final String? selected;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final slots = ref.watch(timeSlotsProvider(date));

    return slots.when(
      loading: () => const Padding(
        padding: EdgeInsets.all(16),
        child: Center(child: CircularProgressIndicator()),
      ),
      error: (e, _) => LoadError(
        error: e,
        onRetry: () => ref.invalidate(timeSlotsProvider(date)),
      ),
      data: (list) {
        if (!list.any((s) => s.available)) {
          return Text(
            l10n.noSlotsLeft,
            style: const TextStyle(color: AppColors.muted),
          );
        }
        // Three columns of about 40 pt; with Larger Text the chips grow with the text
        // and drop to two columns, so "10:00 ص" is never cut (test plan TP-64).
        final scaler = MediaQuery.textScalerOf(context);
        return GridView(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: scaler.scale(1) > 1.3 ? 2 : 3,
            mainAxisSpacing: 8,
            crossAxisSpacing: 8,
            mainAxisExtent: scaler.scale(40),
          ),
          children: [
            for (final s in list)
              _SlotChip(
                slot: s,
                label: slotLabel(l10n, s.time),
                selected: s.time == selected,
                onTap: () => onSelected(s.time),
              ),
          ],
        );
      },
    );
  }
}

class _SlotChip extends StatelessWidget {
  const _SlotChip({
    required this.slot,
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final TimeSlot slot;
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final enabled = slot.available;
    return Material(
      key: Key('slot-${slot.time}'),
      color: selected
          ? AppColors.primary
          : enabled
          ? AppColors.surface
          : AppColors.background,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(
          color: selected ? AppColors.primary : AppColors.border,
        ),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: enabled ? onTap : null,
        child: Center(
          child: Text(
            label,
            style: TextStyle(
              fontWeight: FontWeight.w600,
              color: selected
                  ? Colors.white
                  : enabled
                  ? AppColors.text
                  : AppColors.muted.withValues(alpha: 0.5),
              decoration: enabled ? null : TextDecoration.lineThrough,
            ),
          ),
        ),
      ),
    );
  }
}
