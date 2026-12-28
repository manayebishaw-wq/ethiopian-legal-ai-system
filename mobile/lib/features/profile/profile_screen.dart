import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_colors.dart';
import '../../providers/app_providers.dart';
import '../admin/admin_ocr_screen.dart';
import '../authentication/login_screen.dart';
import '../billing/pricing_screen.dart';
import '../billing/workspace_screen.dart';

class ProfileFeatureScreen extends ConsumerStatefulWidget {
  const ProfileFeatureScreen({super.key});

  @override
  ConsumerState<ProfileFeatureScreen> createState() => _ProfileFeatureScreenState();
}

class _ProfileFeatureScreenState extends ConsumerState<ProfileFeatureScreen> {
  Map<String, dynamic>? _dashboard;
  bool _loadingDash = false;

  Future<void> _loadDashboard() async {
    if (!ref.read(authProvider).isLoggedIn) return;
    setState(() => _loadingDash = true);
    try {
      final res = await ref.read(apiServiceProvider).fetchUserDashboard();
      if (mounted) setState(() => _dashboard = res);
    } catch (_) {
    } finally {
      if (mounted) setState(() => _loadingDash = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authProvider);
    final lang = ref.watch(localeProvider);
    final theme = ref.watch(themeProvider);
    final i18n = ref.watch(i18nProvider);

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: auth.isLoggedIn
                ? Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(auth.fullName ?? auth.email ?? '', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppColors.navy)),
                      Text('${auth.email} · ${auth.role?.toUpperCase()}', style: const TextStyle(color: AppColors.textSecondary)),
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          OutlinedButton.icon(
                            onPressed: _loadingDash ? null : _loadDashboard,
                            icon: const Icon(Icons.refresh),
                            label: const Text('Load My Workspace'),
                          ),
                          if (auth.isAdmin)
                            FilledButton.icon(
                              onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const AdminOcrScreen())),
                              icon: const Icon(Icons.document_scanner),
                              label: Text(i18n.t('adminOcr')),
                            ),
                          OutlinedButton.icon(
                            onPressed: () => ref.read(authProvider.notifier).signOut(),
                            icon: const Icon(Icons.logout),
                            label: Text(i18n.t('logout')),
                          ),
                        ],
                      ),
                    ],
                  )
                : Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text(i18n.t('appName'), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 12),
                      FilledButton(
                        onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen())),
                        child: Text(i18n.t('login')),
                      ),
                    ],
                  ),
          ),
        ),
        if (_dashboard != null) ...[
          const SizedBox(height: 12),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Personal Legal Workspace', style: TextStyle(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  Text(
                    'Bookmarks: ${_dashboard!['bookmarks_count'] ?? 0} · Searches: ${_dashboard!['searches_count'] ?? 0} · AI Sessions: ${_dashboard!['conversations_count'] ?? 0}',
                  ),
                  const SizedBox(height: 8),
                  ...((_dashboard!['recent_searches'] as List<dynamic>? ?? []).take(5)).map(
                    (h) => ListTile(
                      dense: true,
                      leading: const Icon(Icons.history, size: 16),
                      title: Text(h['query']?.toString() ?? ''),
                      subtitle: Text('${h['results_count'] ?? 0} hits'),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text('Subscription & Institutional Access', style: TextStyle(fontWeight: FontWeight.bold, color: AppColors.navy)),
                const SizedBox(height: 6),
                const Text(
                  'Upgrade or manage Free, Premium, Professional, Law Firm, University, or Enterprise plans with Telebirr & Chapa.',
                  style: TextStyle(fontSize: 12, color: AppColors.textSecondary),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    FilledButton.icon(
                      onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const PricingScreen())),
                      style: FilledButton.styleFrom(backgroundColor: AppColors.gold),
                      icon: const Icon(Icons.workspace_premium),
                      label: Text(i18n.t('pricing')),
                    ),
                    OutlinedButton.icon(
                      onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const WorkspaceScreen())),
                      icon: const Icon(Icons.groups_outlined),
                      label: Text(i18n.t('workspace')),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Language / ቋንቋ', style: TextStyle(fontWeight: FontWeight.bold)),
                const SizedBox(height: 10),
                SegmentedButton<String>(
                  segments: const [
                    ButtonSegment(value: 'en', label: Text('English')),
                    ButtonSegment(value: 'am', label: Text('አማርኛ')),
                  ],
                  selected: {lang},
                  onSelectionChanged: (sel) => ref.read(localeProvider.notifier).setLocale(sel.first),
                ),
                const Divider(height: 24),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text(i18n.t('darkMode'), style: const TextStyle(fontWeight: FontWeight.bold)),
                  value: theme == 'dark',
                  onChanged: (_) => ref.read(themeProvider.notifier).toggle(),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
