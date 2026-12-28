import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_colors.dart';
import '../../models/filters.dart';
import '../../models/search_hit.dart';
import '../../providers/app_providers.dart';
import '../../services/api_service.dart';
import '../../widgets/result_card.dart';
import '../../widgets/upgrade_banner.dart';
import '../documents/document_detail_screen.dart';
import '../voice_search/voice_search_screen.dart';

class SearchFeatureScreen extends ConsumerStatefulWidget {
  const SearchFeatureScreen({super.key});

  @override
  ConsumerState<SearchFeatureScreen> createState() => _SearchFeatureScreenState();
}

class _SearchFeatureScreenState extends ConsumerState<SearchFeatureScreen> {
  final _queryCtrl = TextEditingController();
  final _volumeCtrl = TextEditingController();
  SearchFilters _filters = const SearchFilters.empty();
  SearchResponse? _response;
  List<SearchSuggestionItem> _liveSuggestions = const [];
  Timer? _debounce;
  bool _loading = false;
  String _error = '';
  ApiException? _upgradeErr;
  int _page = 1;

  @override
  void dispose() {
    _debounce?.cancel();
    _queryCtrl.dispose();
    _volumeCtrl.dispose();
    super.dispose();
  }

  void _onQueryChanged(String val) {
    _debounce?.cancel();
    final trimmed = val.trim();
    if (trimmed.length < 2) {
      if (_liveSuggestions.isNotEmpty) setState(() => _liveSuggestions = const []);
      return;
    }
    _debounce = Timer(const Duration(milliseconds: 280), () async {
      try {
        final sugs = await ref.read(apiServiceProvider).fetchSuggestions(trimmed);
        if (mounted) setState(() => _liveSuggestions = sugs);
      } catch (_) {}
    });
  }

  Future<void> _runSearch([String? override, int targetPage = 1]) async {
    final q = (override ?? _queryCtrl.text).trim();
    if (q.length < 2) return;
    final activeFilters = _filters.copyWith(
      volume: _volumeCtrl.text.trim().isEmpty ? null : _volumeCtrl.text.trim(),
      clearVolume: _volumeCtrl.text.trim().isEmpty,
    );
    setState(() {
      _loading = true;
      _error = '';
      _upgradeErr = null;
      _liveSuggestions = const [];
      _page = targetPage;
    });
    try {
      final res = await ref.read(apiServiceProvider).search(q, activeFilters, page: targetPage);
      if (!mounted) return;
      setState(() => _response = res);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        if (e is ApiException && e.isUpgradeRequired) {
          _upgradeErr = e;
          _error = '';
        } else {
          _upgradeErr = null;
          _error = e is ApiException ? e.message : ref.read(i18nProvider).t('networkError');
        }
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _openFilterSheet(AppMeta? meta) async {
    String? docType = _filters.documentType;
    String? cat = _filters.category;
    String? lang = _filters.language;
    String? inst = _filters.institution;
    String? verif = _filters.verificationStatus;
    String? sourceKind = _filters.sourceKind;
    String sort = _filters.sort;
    final yFromCtrl = TextEditingController(text: _filters.yearFrom?.toString() ?? '');
    final yToCtrl = TextEditingController(text: _filters.yearTo?.toString() ?? '');

    final applied = await showModalBottomSheet<SearchFilters>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.fromLTRB(20, 20, 20, MediaQuery.of(ctx).viewInsets.bottom + 20),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(ref.read(i18nProvider).t('filters'), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppColors.navy)),
                    TextButton(
                      onPressed: () {
                        _volumeCtrl.clear();
                        Navigator.pop(ctx, const SearchFilters.empty());
                      },
                      child: Text(ref.read(i18nProvider).t('clearFilters')),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String?>(
                  initialValue: docType,
                  isExpanded: true,
                  decoration: const InputDecoration(labelText: 'Document Type'),
                  items: [
                    const DropdownMenuItem(value: null, child: Text('All types')),
                    ...(meta?.documentTypes ?? ['constitution', 'proclamation', 'laws', 'regulation', 'case', 'judgment', 'other'])
                        .map((dt) => DropdownMenuItem(value: dt, child: Text(dt))),
                  ],
                  onChanged: (v) => setModalState(() => docType = v),
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String?>(
                  initialValue: cat,
                  isExpanded: true,
                  decoration: const InputDecoration(labelText: 'Legal Category'),
                  items: [
                    const DropdownMenuItem(value: null, child: Text('All categories')),
                    ...(meta?.categories ?? []).map((c) => DropdownMenuItem(value: c.slug, child: Text(c.nameEn))),
                  ],
                  onChanged: (v) => setModalState(() => cat = v),
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String?>(
                  initialValue: lang,
                  isExpanded: true,
                  decoration: const InputDecoration(labelText: 'Language'),
                  items: const [
                    DropdownMenuItem(value: null, child: Text('All languages')),
                    DropdownMenuItem(value: 'en', child: Text('English (en)')),
                    DropdownMenuItem(value: 'am', child: Text('Amharic (am)')),
                    DropdownMenuItem(value: 'mul', child: Text('Bilingual (mul)')),
                  ],
                  onChanged: (v) => setModalState(() => lang = v),
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String?>(
                  initialValue: inst,
                  isExpanded: true,
                  decoration: const InputDecoration(labelText: 'Institution'),
                  items: [
                    const DropdownMenuItem(value: null, child: Text('All institutions')),
                    ...(meta?.institutions ?? []).map((i) => DropdownMenuItem(value: i, child: Text(i))),
                  ],
                  onChanged: (v) => setModalState(() => inst = v),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: yFromCtrl,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(labelText: 'Year From'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: TextField(
                        controller: yToCtrl,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(labelText: 'Year To'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: DropdownButtonFormField<String?>(
                        initialValue: verif,
                        isExpanded: true,
                        decoration: const InputDecoration(labelText: 'Verification'),
                        items: const [
                          DropdownMenuItem(value: null, child: Text('Any')),
                          DropdownMenuItem(value: 'verified', child: Text('Verified')),
                          DropdownMenuItem(value: 'unverified', child: Text('Unverified')),
                        ],
                        onChanged: (v) => setModalState(() => verif = v),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: DropdownButtonFormField<String?>(
                        initialValue: sourceKind,
                        isExpanded: true,
                        decoration: const InputDecoration(labelText: 'Source'),
                        items: const [
                          DropdownMenuItem(value: null, child: Text('All sources')),
                          DropdownMenuItem(value: 'legislation', child: Text('Legislation')),
                          DropdownMenuItem(value: 'court_decision', child: Text('Court Decisions')),
                        ],
                        onChanged: (v) => setModalState(() => sourceKind = v),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  initialValue: sort,
                  isExpanded: true,
                  decoration: const InputDecoration(labelText: 'Sort Order'),
                  items: const [
                    DropdownMenuItem(value: 'relevance', child: Text('Relevance Score')),
                    DropdownMenuItem(value: 'newest', child: Text('Newest Year')),
                    DropdownMenuItem(value: 'oldest', child: Text('Oldest Year')),
                  ],
                  onChanged: (v) => setModalState(() => sort = v ?? 'relevance'),
                ),
                const SizedBox(height: 16),
                FilledButton(
                  onPressed: () {
                    Navigator.pop(
                      ctx,
                      SearchFilters(
                        documentType: docType,
                        category: cat,
                        language: lang,
                        institution: inst,
                        volume: _volumeCtrl.text.trim().isEmpty ? null : _volumeCtrl.text.trim(),
                        yearFrom: int.tryParse(yFromCtrl.text.trim()),
                        yearTo: int.tryParse(yToCtrl.text.trim()),
                        verificationStatus: verif,
                        sourceKind: sourceKind,
                        sort: sort,
                      ),
                    );
                  },
                  child: const Text('Apply Filters'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    yFromCtrl.dispose();
    yToCtrl.dispose();
    if (applied != null && mounted) {
      setState(() => _filters = applied);
      if (_queryCtrl.text.trim().length >= 2) {
        _runSearch(null, 1);
      }
    }
  }

  void _openCatalogueSheet(String title, List<CatalogueEntryItem> entries) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.72,
        builder: (ctx, scrollCtrl) => Column(
          children: [
            Padding(
              padding: const EdgeInsets.all(16),
              child: Text(title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold, color: AppColors.navy)),
            ),
            Expanded(
              child: ListView.builder(
                controller: scrollCtrl,
                itemCount: entries.length,
                itemBuilder: (_, idx) {
                  final e = entries[idx];
                  return ListTile(
                    title: Text(e.titleEn, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                    subtitle: Text(
                      '${e.proclamationNumber ?? e.volumeNumber} · ${e.effectiveClause}',
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 12),
                    ),
                    trailing: Chip(
                      label: Text(e.indexed ? 'Indexed' : 'Ref', style: const TextStyle(fontSize: 10)),
                    ),
                    onTap: () {
                      Navigator.pop(ctx);
                      final q = e.proclamationNumber ?? e.volumeNumber;
                      _queryCtrl.text = q;
                      _runSearch(q, 1);
                    },
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final i18n = ref.watch(i18nProvider);
    final metaAsync = ref.watch(metaProvider);
    final meta = metaAsync.valueOrNull;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            gradient: AppColors.primaryGradient,
            borderRadius: BorderRadius.circular(20),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(i18n.t('appName'), style: const TextStyle(color: AppColors.goldBright, fontWeight: FontWeight.bold, fontSize: 12, letterSpacing: 1.4)),
              const SizedBox(height: 6),
              Text(i18n.t('product'), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 18)),
              const SizedBox(height: 10),
              if (meta != null)
                Text(
                  '${meta.totalPublishedDocuments} docs · ${meta.totalIndexedPassages} passages · ${meta.totalCourtCases} cases',
                  style: const TextStyle(color: Colors.white70, fontSize: 12),
                ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _queryCtrl,
                      onChanged: _onQueryChanged,
                      onSubmitted: (_) => _runSearch(),
                      decoration: InputDecoration(
                        hintText: i18n.t('searchHint'),
                        prefixIcon: const Icon(Icons.search),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  IconButton.filled(
                    onPressed: () {
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (_) => VoiceSearchScreen(
                            onSubmitTranscript: (t) {
                              _queryCtrl.text = t;
                              _runSearch(t);
                            },
                          ),
                        ),
                      );
                    },
                    style: IconButton.styleFrom(backgroundColor: AppColors.gold),
                    icon: const Icon(Icons.mic, color: Colors.white),
                  ),
                ],
              ),
              if (_liveSuggestions.isNotEmpty) ...[
                const SizedBox(height: 8),
                Container(
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12)),
                  child: Column(
                    children: _liveSuggestions.take(5).map((s) {
                      return ListTile(
                        dense: true,
                        title: Text(s.text, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, color: AppColors.navy)),
                        trailing: Text(s.indexed ? s.kind : 'catalogue', style: const TextStyle(fontSize: 10, color: AppColors.teal)),
                        onTap: () {
                          final next = s.proclamationNumber ?? s.text;
                          _queryCtrl.text = next;
                          _runSearch(next, 1);
                        },
                      );
                    }).toList(),
                  ),
                ),
              ],
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _volumeCtrl,
                      onSubmitted: (_) => _runSearch(),
                      decoration: const InputDecoration(
                        hintText: 'Volume (e.g. Vol. 24, 25th Year)',
                        prefixIcon: Icon(Icons.menu_book_outlined),
                        contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  OutlinedButton.icon(
                    onPressed: () => _openFilterSheet(meta),
                    style: OutlinedButton.styleFrom(foregroundColor: Colors.white, side: const BorderSide(color: Colors.white38)),
                    icon: const Icon(Icons.tune, size: 18),
                    label: Text(_filters.activeCount > 0 ? '${i18n.t('filters')} (${_filters.activeCount})' : i18n.t('filters')),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: [
                    for (final m in const [
                      ('basic', 'Basic (Free)', Icons.search),
                      ('advanced', 'Advanced AI (Pro+)', Icons.auto_awesome),
                      ('custom_ai', 'Custom AI (Enterprise)', Icons.business),
                    ])
                      Padding(
                        padding: const EdgeInsets.only(right: 6),
                        child: ChoiceChip(
                          avatar: Icon(m.$3, size: 15),
                          label: Text(m.$2, style: const TextStyle(fontSize: 11)),
                          selected: _filters.searchMode == m.$1,
                          onSelected: (_) {
                            setState(() {
                              _filters = _filters.copyWith(
                                searchMode: m.$1,
                                collectionScope: m.$1 == 'custom_ai' ? 'all' : 'public',
                              );
                            });
                            if (_queryCtrl.text.trim().length >= 2) _runSearch(null, 1);
                          },
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: _loading ? null : () => _runSearch(),
                  style: FilledButton.styleFrom(backgroundColor: AppColors.teal),
                  child: Text(i18n.t('search')),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 6,
          children: [
            if (meta != null && meta.legalCodes.isNotEmpty)
              ActionChip(
                avatar: const Icon(Icons.book, size: 16),
                label: Text('7 Ethiopian Codes (${meta.legalCodes.length})', style: const TextStyle(fontSize: 12)),
                onPressed: () => _openCatalogueSheet('7 Ethiopian Codes', meta.legalCodes),
              ),
            if (meta != null && meta.negaritGazetaLaws.isNotEmpty)
              ActionChip(
                avatar: const Icon(Icons.article, size: 16),
                label: Text('Federal Negarit Gazeta (${meta.negaritGazetaLaws.length})', style: const TextStyle(fontSize: 12)),
                onPressed: () => _openCatalogueSheet('Federal Negarit Gazeta Laws', meta.negaritGazetaLaws),
              ),
            if (meta != null && meta.cassationVolumes.isNotEmpty)
              ActionChip(
                avatar: const Icon(Icons.gavel, size: 16),
                label: Text('Cassation Vols. 1–${meta.cassationVolumes.length}', style: const TextStyle(fontSize: 12)),
                onPressed: () => _openCatalogueSheet('Cassation Division Volumes', meta.cassationVolumes),
              ),
            ...['Federal Negarit Gazeta', 'Criminal Code 414/2004', 'Article 2', 'አዋጅ'].map((chip) {
              return ActionChip(
                label: Text(chip, style: const TextStyle(fontSize: 12)),
                onPressed: () {
                  _queryCtrl.text = chip;
                  _runSearch(chip, 1);
                },
              );
            }),
          ],
        ),
        if (_loading) const Padding(padding: EdgeInsets.all(24), child: Center(child: CircularProgressIndicator())),
        if (_upgradeErr != null)
          Padding(
            padding: const EdgeInsets.only(top: 12),
            child: UpgradeBannerCard(error: _upgradeErr!),
          ),
        if (_error.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 12),
            child: Text(_error, style: const TextStyle(color: AppColors.error)),
          ),
        if (_response != null && !_loading) ...[
          const SizedBox(height: 16),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('${i18n.t('results')} (${_response!.results.length})', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppColors.navy)),
              Text('${_response!.language.toUpperCase()} · ${_response!.tookMs}ms', style: const TextStyle(fontSize: 12, color: AppColors.teal)),
            ],
          ),
          const SizedBox(height: 8),
          if (_response!.results.isEmpty)
            Card(child: Padding(padding: const EdgeInsets.all(16), child: Text(i18n.t('noResults')))),
          ..._response!.results.map((hit) => ResultCard(
                hit: hit,
                onTap: () => Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => DocumentReaderScreen(documentId: hit.documentId)),
                ),
              )),
          if (_response!.suggestions.isNotEmpty) ...[
            const SizedBox(height: 12),
            const Text('Suggested Codes, Gazeta Laws & Volumes', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: AppColors.teal)),
            const SizedBox(height: 6),
            Wrap(
              spacing: 8,
              runSpacing: 6,
              children: _response!.suggestions.map((s) {
                return ActionChip(
                  label: Text(s.text, style: const TextStyle(fontSize: 11)),
                  onPressed: () {
                    final next = s.proclamationNumber ?? s.text;
                    _queryCtrl.text = next;
                    _runSearch(next, 1);
                  },
                );
              }).toList(),
            ),
          ],
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              if (_page > 1)
                OutlinedButton(
                  onPressed: () => _runSearch(null, _page - 1),
                  child: const Text('Prev'),
                ),
              if (_page > 1) const SizedBox(width: 12),
              if (_response!.results.length >= 12)
                OutlinedButton(
                  onPressed: () => _runSearch(null, _page + 1),
                  child: const Text('Next'),
                ),
            ],
          ),
        ],
      ],
    );
  }
}
