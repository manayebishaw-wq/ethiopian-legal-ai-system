import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_colors.dart';
import '../../providers/app_providers.dart';
import '../assistant/assistant_screen.dart';
import '../billing/pricing_screen.dart';
import '../bookmarks/bookmarks_screen.dart';
import '../documents/documents_screen.dart';
import '../profile/profile_screen.dart';
import '../search/search_screen.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  int _index = 0;

  @override
  Widget build(BuildContext context) {
    final i18n = ref.watch(i18nProvider);
    final lang = ref.watch(localeProvider);

    const pages = [
      SearchFeatureScreen(),
      DocumentsFeatureScreen(),
      AssistantFeatureScreen(),
      BookmarksAndCasesScreen(),
      ProfileFeatureScreen(),
    ];

    return Scaffold(
      appBar: AppBar(
        title: Text(i18n.t('appName')),
        actions: [
          IconButton(
            tooltip: i18n.t('pricing'),
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const PricingScreen())),
            icon: const Icon(Icons.workspace_premium, color: AppColors.goldBright),
          ),
          IconButton(
            tooltip: i18n.t('darkMode'),
            onPressed: () => ref.read(themeProvider.notifier).toggle(),
            icon: Icon(ref.watch(themeProvider) == 'dark' ? Icons.light_mode : Icons.dark_mode),
          ),
          TextButton(
            onPressed: () {
              ref.read(localeProvider.notifier).setLocale(lang == 'en' ? 'am' : 'en');
            },
            child: Text(
              lang == 'en' ? 'አማ' : 'EN',
              style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
            ),
          ),
        ],
      ),
      body: IndexedStack(index: _index, children: pages),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index,
        onDestinationSelected: (i) => setState(() => _index = i),
        destinations: [
          NavigationDestination(icon: const Icon(Icons.search), label: i18n.t('search')),
          NavigationDestination(icon: const Icon(Icons.library_books), label: i18n.t('documents')),
          NavigationDestination(icon: const Icon(Icons.auto_awesome), label: i18n.t('assistant')),
          NavigationDestination(icon: const Icon(Icons.gavel), label: i18n.t('cases')),
          NavigationDestination(icon: const Icon(Icons.person), label: i18n.t('profile')),
        ],
      ),
    );
  }
}
