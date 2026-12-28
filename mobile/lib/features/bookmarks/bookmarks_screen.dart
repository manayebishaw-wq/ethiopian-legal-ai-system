import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_colors.dart';
import '../../models/court_case.dart';
import '../../providers/app_providers.dart';
import '../../services/api_service.dart';
import '../../widgets/upgrade_banner.dart';
import '../documents/document_detail_screen.dart';

class BookmarksAndCasesScreen extends ConsumerStatefulWidget {
  const BookmarksAndCasesScreen({super.key});

  @override
  ConsumerState<BookmarksAndCasesScreen> createState() => _BookmarksAndCasesScreenState();
}

class _BookmarksAndCasesScreenState extends ConsumerState<BookmarksAndCasesScreen> {
  final _caseQueryCtrl = TextEditingController();
  String? _courtLevel;
  String? _volumeNumber;
  CaseListResult? _cases;
  List<Map<String, dynamic>> _bookmarks = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _caseQueryCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    final api = ref.read(apiServiceProvider);
    final auth = ref.read(authProvider);
    try {
      final c = await api.searchCases(
        query: _caseQueryCtrl.text.trim(),
        courtLevel: _courtLevel,
        volumeNumber: _volumeNumber,
      );
      List<Map<String, dynamic>> bms = [];
      if (auth.isLoggedIn) {
        bms = await api.fetchBookmarks();
      }
      if (!mounted) return;
      setState(() {
        _cases = c;
        _bookmarks = bms;
      });
    } catch (_) {
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _openCaseDetail(String id) async {
    try {
      final detail = await ref.read(apiServiceProvider).fetchCaseDetail(id);
      if (!mounted) return;
      Navigator.push(
        context,
        MaterialPageRoute(builder: (_) => _CaseDetailPage(detail: detail)),
      );
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final i18n = ref.watch(i18nProvider);
    final meta = ref.watch(metaProvider).valueOrNull;

    return DefaultTabController(
      length: 2,
      child: Column(
        children: [
          TabBar(
            tabs: [Tab(text: i18n.t('cases')), Tab(text: i18n.t('bookmarks'))],
          ),
          Expanded(
            child: TabBarView(
              children: [
                Column(
                  children: [
                    Padding(
                      padding: const EdgeInsets.fromLTRB(16, 12, 16, 6),
                      child: Column(
                        children: [
                          TextField(
                            controller: _caseQueryCtrl,
                            onSubmitted: (_) => _load(),
                            decoration: InputDecoration(
                              hintText: 'Search case #, facts, Cassation holding…',
                              prefixIcon: const Icon(Icons.search),
                              suffixIcon: IconButton(icon: const Icon(Icons.arrow_forward), onPressed: _load),
                            ),
                          ),
                          const SizedBox(height: 8),
                          Row(
                            children: [
                              Expanded(
                                child: DropdownButtonFormField<String?>(
                                  initialValue: _courtLevel,
                                  isDense: true,
                                  isExpanded: true,
                                  decoration: const InputDecoration(labelText: 'Court Level'),
                                  items: [
                                    const DropdownMenuItem(value: null, child: Text('All levels', overflow: TextOverflow.ellipsis)),
                                    ...(meta?.courtLevels ?? ['Federal Supreme Court Cassation Division', 'Federal Supreme Court'])
                                        .map((lvl) => DropdownMenuItem(value: lvl, child: Text(lvl, overflow: TextOverflow.ellipsis))),
                                  ],
                                  onChanged: (v) {
                                    setState(() => _courtLevel = v);
                                    _load();
                                  },
                                ),
                              ),
                              const SizedBox(width: 8),
                              SizedBox(
                                width: 130,
                                child: DropdownButtonFormField<String?>(
                                  initialValue: _volumeNumber,
                                  isDense: true,
                                  isExpanded: true,
                                  decoration: const InputDecoration(labelText: 'Volume'),
                                  items: [
                                    const DropdownMenuItem(value: null, child: Text('All Vols')),
                                    ...List.generate(26, (i) => 'Vol. ${i + 1}')
                                        .map((v) => DropdownMenuItem(value: v, child: Text(v))),
                                  ],
                                  onChanged: (v) {
                                    setState(() => _volumeNumber = v);
                                    _load();
                                  },
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    Expanded(
                      child: _loading
                          ? const Center(child: CircularProgressIndicator())
                          : RefreshIndicator(
                              onRefresh: _load,
                              child: ListView(
                                padding: const EdgeInsets.all(16),
                                children: [
                                  if (_cases != null && !_cases!.collectionPopulated)
                                    Card(
                                      child: Padding(
                                        padding: const EdgeInsets.all(16),
                                        child: Text(_cases!.notice ?? i18n.t('casesEmpty')),
                                      ),
                                    ),
                                  ...(_cases?.items ?? []).map((c) => Card(
                                        margin: const EdgeInsets.only(bottom: 10),
                                        child: ListTile(
                                          title: Text('${c.caseNumber} — ${c.caseTitle}', style: const TextStyle(fontWeight: FontWeight.bold)),
                                          subtitle: Text(
                                            '${c.courtName} · ${c.courtLevel}${c.volumeNumber != null ? ' · ${c.volumeNumber}' : ''}',
                                          ),
                                          trailing: const Icon(Icons.compare_arrows),
                                          onTap: () => _openCaseDetail(c.id),
                                        ),
                                      )),
                                ],
                              ),
                            ),
                    ),
                  ],
                ),
                ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    if (_bookmarks.isEmpty)
                      const Card(
                        child: Padding(
                          padding: EdgeInsets.all(16),
                          child: Text('Sign in and bookmark documents or cases to view them here.'),
                        ),
                      ),
                    ..._bookmarks.map((b) {
                      final doc = b['document'] as Map<String, dynamic>?;
                      final c = b['court_case'] as Map<String, dynamic>?;
                      return Card(
                        margin: const EdgeInsets.only(bottom: 10),
                        child: ListTile(
                          title: Text(doc?['title']?.toString() ?? c?['case_title']?.toString() ?? 'Saved Legal Record'),
                          subtitle: c != null ? Text(c['case_number']?.toString() ?? '') : null,
                          trailing: IconButton(
                            icon: const Icon(Icons.delete_outline, color: AppColors.error),
                            onPressed: () async {
                              await ref.read(apiServiceProvider).removeBookmark(b['id'].toString());
                              await _load();
                            },
                          ),
                          onTap: doc != null
                              ? () => Navigator.push(
                                    context,
                                    MaterialPageRoute(builder: (_) => DocumentReaderScreen(documentId: doc['id'].toString())),
                                  )
                              : c != null
                                  ? () => _openCaseDetail(c['id'].toString())
                                  : null,
                        ),
                      );
                    }),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _CaseDetailPage extends ConsumerStatefulWidget {
  final CaseDetailModel detail;
  const _CaseDetailPage({required this.detail});

  @override
  ConsumerState<_CaseDetailPage> createState() => _CaseDetailPageState();
}

class _CaseDetailPageState extends ConsumerState<_CaseDetailPage> {
  List<SimilarCaseComparison>? _deepComps;
  ApiException? _upgradeErr;
  bool _comparing = false;

  Future<void> _deepCompare() async {
    setState(() {
      _comparing = true;
      _upgradeErr = null;
    });
    try {
      final res = await ref.read(apiServiceProvider).deepCompareCases(widget.detail.id);
      if (mounted) setState(() => _deepComps = res);
    } catch (e) {
      if (mounted && e is ApiException && e.isUpgradeRequired) {
        setState(() => _upgradeErr = e);
      }
    } finally {
      if (mounted) setState(() => _comparing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final detail = widget.detail;
    final i18n = ref.watch(i18nProvider);
    final auth = ref.watch(authProvider);
    final comparisons = _deepComps ?? detail.similarComparisons;

    return Scaffold(
      appBar: AppBar(
        title: Text(detail.caseNumber),
        actions: [
          if (auth.isLoggedIn)
            IconButton(
              icon: const Icon(Icons.bookmark_add_outlined, color: AppColors.goldBright),
              onPressed: () async {
                await ref.read(apiServiceProvider).addBookmark(caseId: detail.id);
                if (context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Case bookmarked.')));
                }
              },
            ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(detail.caseTitle, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppColors.navy)),
          const SizedBox(height: 6),
          Text('${detail.courtName} (${detail.courtLevel})${detail.volumeNumber != null ? ' · ${detail.volumeNumber}' : ''}'),
          if (detail.decisionDate != null) Text('Decided: ${detail.decisionDate}'),
          if (detail.summary != null && detail.summary!.isNotEmpty) ...[
            const SizedBox(height: 12),
            Card(child: Padding(padding: const EdgeInsets.all(14), child: Text(detail.summary!))),
          ],
          if (detail.judgmentText != null && detail.judgmentText!.isNotEmpty) ...[
            const SizedBox(height: 10),
            const Text('Judgment Holding (Anonymized)', style: TextStyle(fontWeight: FontWeight.bold)),
            const SizedBox(height: 6),
            Card(child: Padding(padding: const EdgeInsets.all(14), child: Text(detail.judgmentText!, style: const TextStyle(height: 1.5)))),
          ],
          if (detail.references.isNotEmpty) ...[
            const SizedBox(height: 14),
            const Text('Referenced Statutory Provisions', style: TextStyle(fontWeight: FontWeight.bold, color: AppColors.gold)),
            ...detail.references.map((r) => ListTile(
                  leading: const Icon(Icons.article, color: AppColors.teal),
                  title: Text(r.documentTitle),
                  subtitle: Text(r.articleNumber ?? r.proclamationNumber ?? ''),
                  onTap: () => Navigator.push(
                    context,
                    MaterialPageRoute(builder: (_) => DocumentReaderScreen(documentId: r.documentId)),
                  ),
                )),
          ],
          const SizedBox(height: 16),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(i18n.t('compareCases'), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppColors.navy)),
              ),
              OutlinedButton.icon(
                onPressed: _comparing ? null : _deepCompare,
                icon: const Icon(Icons.auto_awesome, size: 16),
                label: Text(_comparing ? 'Comparing…' : 'Deep Compare (Pro+)', style: const TextStyle(fontSize: 11)),
              ),
            ],
          ),
          if (_upgradeErr != null)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: UpgradeBannerCard(error: _upgradeErr!),
            ),
          const SizedBox(height: 8),
          if (comparisons.isEmpty)
            const Text('No similar court decisions are available for comparison yet.')
          else
            ...comparisons.map((comp) => Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(
                              child: Text(
                                '${comp.courtCase.caseNumber} — ${comp.courtCase.caseTitle}',
                                style: const TextStyle(fontWeight: FontWeight.bold),
                              ),
                            ),
                            Text('${(comp.similarityScore * 100).round()}% similar', style: const TextStyle(color: AppColors.teal, fontWeight: FontWeight.bold, fontSize: 12)),
                          ],
                        ),
                        const SizedBox(height: 6),
                        if (comp.similarities.isNotEmpty)
                          Text('Similarities: ${comp.similarities.join(' ')}', style: const TextStyle(fontSize: 12, color: AppColors.teal)),
                        if (comp.differences.isNotEmpty)
                          Padding(
                            padding: const EdgeInsets.only(top: 4),
                            child: Text('Differences: ${comp.differences.join(' ')}', style: const TextStyle(fontSize: 12, color: AppColors.textSecondary)),
                          ),
                      ],
                    ),
                  ),
                )),
        ],
      ),
    );
  }
}
