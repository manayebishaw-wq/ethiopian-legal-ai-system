import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_colors.dart';
import '../../models/billing.dart';
import '../../providers/app_providers.dart';
import '../../services/api_service.dart';
import '../authentication/login_screen.dart';
import 'workspace_screen.dart';

class PricingScreen extends ConsumerStatefulWidget {
  const PricingScreen({super.key});

  @override
  ConsumerState<PricingScreen> createState() => _PricingScreenState();
}

class _PricingScreenState extends ConsumerState<PricingScreen> {
  List<SubscriptionPlanModel> _plans = const [];
  SubscriptionStatusModel? _subStatus;
  String _cycle = 'monthly';
  String _currency = 'ETB';
  bool _loading = true;
  bool _busy = false;
  String _msg = '';
  String _err = '';

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _err = '';
    });
    try {
      final api = ref.read(apiServiceProvider);
      final plans = await api.fetchPlans();
      SubscriptionStatusModel? status;
      if (ref.read(authProvider).isLoggedIn) {
        try {
          status = await api.fetchMySubscription();
        } catch (_) {}
      }
      if (mounted) {
        setState(() {
          _plans = plans;
          _subStatus = status;
        });
      }
    } catch (e) {
      if (mounted) setState(() => _err = e is ApiException ? e.message : e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  String _priceLabel(SubscriptionPlanModel p) {
    final val = _currency == 'USD'
        ? (_cycle == 'yearly' ? p.priceUsdYearly : p.priceUsdMonthly)
        : (_cycle == 'yearly' ? p.priceEtbYearly : p.priceEtbMonthly);
    if (val == 0) return 'Free';
    return _currency == 'ETB' ? '${val.toStringAsFixed(0)} ETB' : '\$${val.toStringAsFixed(0)}';
  }

  String _limitStr(int n) => n < 0 ? 'Unlimited' : (n == 0 ? '—' : '$n/mo');

  Future<void> _handleSelectPlan(SubscriptionPlanModel plan) async {
    final auth = ref.read(authProvider);
    if (!auth.isLoggedIn) {
      Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen()));
      return;
    }

    final activeRank = _subStatus?.plan.tierRank ?? 0;
    if (plan.code == 'free' || plan.tierRank < activeRank) {
      setState(() {
        _busy = true;
        _msg = '';
        _err = '';
      });
      try {
        await ref.read(apiServiceProvider).subscribePlan(plan.code, billingCycle: _cycle);
        await _load();
        if (mounted) setState(() => _msg = 'Switched plan to ${plan.nameEn}.');
      } catch (e) {
        if (mounted) setState(() => _err = e is ApiException ? e.message : e.toString());
      } finally {
        if (mounted) setState(() => _busy = false);
      }
      return;
    }

    await _openCheckoutSheet(plan);
  }

  Future<void> _openCheckoutSheet(SubscriptionPlanModel plan) async {
    String provider = 'telebirr';
    final phoneCtrl = TextEditingController();
    final orgCtrl = TextEditingController();
    final domainCtrl = TextEditingController();
    String sheetMsg = '';
    String? txRef;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.fromLTRB(20, 20, 20, MediaQuery.of(ctx).viewInsets.bottom + 24),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  'Upgrade to ${plan.nameEn} (${_priceLabel(plan)})',
                  style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold, color: AppColors.navy),
                ),
                const SizedBox(height: 12),
                SegmentedButton<String>(
                  segments: const [
                    ButtonSegment(value: 'telebirr', label: Text('Telebirr')),
                    ButtonSegment(value: 'chapa', label: Text('Chapa')),
                    ButtonSegment(value: 'manual_bank', label: Text('Bank / PO')),
                  ],
                  selected: {provider},
                  onSelectionChanged: (sel) => setModalState(() => provider = sel.first),
                ),
                const SizedBox(height: 12),
                if (provider == 'telebirr')
                  TextField(
                    controller: phoneCtrl,
                    keyboardType: TextInputType.phone,
                    decoration: const InputDecoration(labelText: 'Telebirr Phone (+2519... / 09...)'),
                  ),
                if (plan.code == 'law_firm' || plan.code == 'university' || plan.code == 'enterprise') ...[
                  const SizedBox(height: 10),
                  TextField(
                    controller: orgCtrl,
                    decoration: const InputDecoration(labelText: 'Organization / Firm / University Name'),
                  ),
                  if (plan.code == 'university') ...[
                    const SizedBox(height: 10),
                    TextField(
                      controller: domainCtrl,
                      decoration: const InputDecoration(labelText: 'University Domain (e.g. aau.edu.et)'),
                    ),
                  ],
                ],
                const SizedBox(height: 12),
                if (sheetMsg.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: Text(sheetMsg, style: const TextStyle(fontSize: 12, color: AppColors.teal, fontWeight: FontWeight.w600)),
                  ),
                if (txRef == null)
                  FilledButton(
                    onPressed: () async {
                      try {
                        final res = await ref.read(apiServiceProvider).startCheckout(
                              planCode: plan.code,
                              provider: provider,
                              billingCycle: _cycle,
                              currency: _currency,
                              phoneNumber: phoneCtrl.text.trim(),
                              organizationName: orgCtrl.text.trim(),
                              licenseDomain: domainCtrl.text.trim(),
                            );
                        final pay = res['payment'] as Map<String, dynamic>?;
                        setModalState(() {
                          txRef = pay?['tx_ref']?.toString();
                          sheetMsg = res['message']?.toString() ?? 'Checkout started.';
                        });
                      } catch (e) {
                        setModalState(() => sheetMsg = e is ApiException ? e.message : e.toString());
                      }
                    },
                    child: Text('Pay ${_priceLabel(plan)} via ${provider.toUpperCase()}'),
                  )
                else
                  FilledButton.icon(
                    onPressed: () async {
                      await ref.read(apiServiceProvider).confirmSandboxPayment(txRef!);
                      if (ctx.mounted) Navigator.pop(ctx);
                      await _load();
                      if (mounted) setState(() => _msg = 'Subscription activated: ${plan.nameEn}');
                    },
                    style: FilledButton.styleFrom(backgroundColor: AppColors.teal),
                    icon: const Icon(Icons.check_circle),
                    label: const Text('Confirm Sandbox Payment & Activate'),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
    phoneCtrl.dispose();
    orgCtrl.dispose();
    domainCtrl.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final i18n = ref.watch(i18nProvider);
    final activeCode = _subStatus?.plan.code ?? 'free';

    return Scaffold(
      appBar: AppBar(
        title: Text(i18n.t('pricing')),
        actions: [
          if (_subStatus?.organization != null)
            IconButton(
              icon: const Icon(Icons.groups),
              onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const WorkspaceScreen())),
            ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: SegmentedButton<String>(
                          segments: const [
                            ButtonSegment(value: 'monthly', label: Text('Monthly')),
                            ButtonSegment(value: 'yearly', label: Text('Yearly')),
                          ],
                          selected: {_cycle},
                          onSelectionChanged: (sel) => setState(() => _cycle = sel.first),
                        ),
                      ),
                      const SizedBox(width: 8),
                      SegmentedButton<String>(
                        segments: const [
                          ButtonSegment(value: 'ETB', label: Text('ETB')),
                          ButtonSegment(value: 'USD', label: Text('USD')),
                        ],
                        selected: {_currency},
                        onSelectionChanged: (sel) => setState(() => _currency = sel.first),
                      ),
                    ],
                  ),
                  if (_subStatus != null) ...[
                    const SizedBox(height: 12),
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Active Plan: ${_subStatus!.plan.nameEn} (${_subStatus!.paymentMode.toUpperCase()})',
                              style: const TextStyle(fontWeight: FontWeight.bold, color: AppColors.teal),
                            ),
                            const SizedBox(height: 6),
                            Wrap(
                              spacing: 8,
                              runSpacing: 6,
                              children: _subStatus!.usage.map((u) {
                                final lim = u.unlimited ? '∞' : u.limit.toString();
                                return Chip(
                                  label: Text('${u.feature.replaceAll('_', ' ')}: ${u.used}/$lim', style: const TextStyle(fontSize: 11)),
                                );
                              }).toList(),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                  if (_msg.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(top: 10),
                      child: Text(_msg, style: const TextStyle(color: AppColors.teal, fontWeight: FontWeight.bold)),
                    ),
                  if (_err.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(top: 10),
                      child: Text(_err, style: const TextStyle(color: AppColors.error)),
                    ),
                  const SizedBox(height: 12),
                  ..._plans.map((p) {
                    final isCurrent = _subStatus != null && p.code == activeCode;
                    return Card(
                      margin: const EdgeInsets.only(bottom: 12),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(18),
                        side: BorderSide(
                          color: isCurrent ? AppColors.teal : (p.isPopular ? AppColors.gold : Colors.transparent),
                          width: isCurrent || p.isPopular ? 1.8 : 0,
                        ),
                      ),
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(p.nameEn, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppColors.navy)),
                                Text(_priceLabel(p), style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold, color: AppColors.gold)),
                              ],
                            ),
                            const SizedBox(height: 4),
                            Text(p.taglineEn, style: const TextStyle(fontSize: 12, color: AppColors.textSecondary)),
                            const SizedBox(height: 8),
                            Text(
                              'AI Qs: ${_limitStr(p.aiQuestionsLimit)} · Search: ${_limitStr(p.searchLimit)} · Voice: ${_limitStr(p.voiceSearchLimit)} · Seats: ${p.maxSeats}',
                              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600),
                            ),
                            const SizedBox(height: 10),
                            SizedBox(
                              width: double.infinity,
                              child: FilledButton(
                                onPressed: isCurrent || _busy ? null : () => _handleSelectPlan(p),
                                style: FilledButton.styleFrom(
                                  backgroundColor: isCurrent ? AppColors.teal : AppColors.navy,
                                ),
                                child: Text(isCurrent ? 'Active Plan' : 'Select ${p.nameEn}'),
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  }),
                ],
              ),
            ),
    );
  }
}
