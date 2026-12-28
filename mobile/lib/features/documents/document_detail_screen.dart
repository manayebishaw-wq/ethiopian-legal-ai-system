import 'dart:io';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_pdfview/flutter_pdfview.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:path_provider/path_provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/theme/app_colors.dart';
import '../../models/billing.dart';
import '../../models/document.dart';
import '../../providers/app_providers.dart';
import '../../services/api_service.dart';
import '../../widgets/upgrade_banner.dart';

class DocumentReaderScreen extends ConsumerStatefulWidget {
  final String documentId;
  const DocumentReaderScreen({super.key, required this.documentId});

  @override
  ConsumerState<DocumentReaderScreen> createState() => _DocumentReaderScreenState();
}

class _DocumentReaderScreenState extends ConsumerState<DocumentReaderScreen> {
  DocumentDetail? _doc;
  DocumentPageView? _pageView;
  String? _localPdfPath;
  int _page = 1;
  bool _loading = true;
  bool _saved = false;
  bool _analyzing = false;
  DocumentAnalysisModel? _analysis;
  ApiException? _analysisUpgradeErr;
  String _analysisErr = '';
  String _error = '';

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = '';
    });
    try {
      final api = ref.read(apiServiceProvider);
      final detail = await api.fetchDocument(widget.documentId);
      DocumentPageView? pageView;
      try {
        pageView = await api.fetchDocumentPage(widget.documentId, 1);
      } catch (_) {}
      if (!mounted) return;
      setState(() {
        _doc = detail;
        _pageView = pageView;
        _page = 1;
      });
      if (detail.title.isNotEmpty && detail.downloadUrl.isNotEmpty) {
        try {
          final dir = await getTemporaryDirectory();
          final target = '${dir.path}/${detail.id}.pdf';
          if (!File(target).existsSync()) {
            await api.downloadDocumentToTemp(detail.id, target);
          }
          if (File(target).existsSync() && detail.contentHash != null && mounted) {
            setState(() => _localPdfPath = target);
          }
        } catch (_) {}
      }
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _goToPage(int nextPage) async {
    if (_doc == null) return;
    final total = _doc!.pageCount > 0 ? _doc!.pageCount : 1;
    if (nextPage < 1 || nextPage > total) return;
    try {
      final pv = await ref.read(apiServiceProvider).fetchDocumentPage(_doc!.id, nextPage);
      if (!mounted) return;
      setState(() {
        _page = nextPage;
        _pageView = pv;
      });
    } catch (_) {}
  }

  Future<void> _bookmark() async {
    if (_doc == null) return;
    try {
      await ref.read(apiServiceProvider).addBookmark(documentId: _doc!.id);
      if (mounted) setState(() => _saved = true);
    } catch (_) {}
  }

  Future<void> _analyze() async {
    if (_doc == null || _analyzing) return;
    setState(() {
      _analyzing = true;
      _analysisUpgradeErr = null;
      _analysisErr = '';
    });
    try {
      final res = await ref.read(apiServiceProvider).analyzeDocument(_doc!.id);
      if (mounted) setState(() => _analysis = res);
    } catch (e) {
      if (mounted) {
        setState(() {
          if (e is ApiException && e.isUpgradeRequired) {
            _analysisUpgradeErr = e;
          } else {
            _analysisErr = e is ApiException ? e.message : e.toString();
          }
        });
      }
    } finally {
      if (mounted) setState(() => _analyzing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final i18n = ref.watch(i18nProvider);
    final auth = ref.watch(authProvider);

    return Scaffold(
      appBar: AppBar(
        title: Text(_doc?.title ?? i18n.t('documents')),
        actions: [
          if (auth.isLoggedIn && _doc != null)
            IconButton(
              icon: Icon(_saved ? Icons.bookmark : Icons.bookmark_border, color: AppColors.goldBright),
              onPressed: _bookmark,
            ),
          if (_doc != null)
            IconButton(
              icon: const Icon(Icons.open_in_new),
              onPressed: () {
                final uri = Uri.parse(ref.read(apiServiceProvider).fileUrl(_doc!.id));
                launchUrl(uri, mode: LaunchMode.externalApplication);
              },
            ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error.isNotEmpty
              ? Center(child: Text(_error, style: const TextStyle(color: AppColors.error)))
              : DefaultTabController(
                  length: _localPdfPath != null ? 3 : 2,
                  child: Column(
                    children: [
                      TabBar(
                        tabs: [
                          const Tab(text: 'Articles & Status'),
                          const Tab(text: 'Page Reader'),
                          if (_localPdfPath != null) const Tab(text: 'Original PDF'),
                        ],
                      ),
                      Expanded(
                        child: TabBarView(
                          children: [
                            ListView(
                              padding: const EdgeInsets.all(16),
                              children: [
                                Text(_doc!.title, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppColors.navy)),
                                const SizedBox(height: 8),
                                Wrap(
                                  spacing: 6,
                                  runSpacing: 6,
                                  children: [
                                    Chip(label: Text(_doc!.documentType)),
                                    if (_doc!.proclamationNumber != null) Chip(label: Text(_doc!.proclamationNumber!)),
                                    if (_doc!.volumeNumber != null) Chip(label: Text(_doc!.volumeNumber!)),
                                    Chip(label: Text('${_doc!.amendmentStatus} · ${_doc!.repealStatus}')),
                                    Chip(label: Text(_doc!.verificationStatus)),
                                  ],
                                ),
                                if (_doc!.effectiveDateRule != null && _doc!.effectiveDateRule!.isNotEmpty) ...[
                                  const SizedBox(height: 8),
                                  Text(_doc!.effectiveDateRule!, style: const TextStyle(color: AppColors.teal, fontSize: 12, fontWeight: FontWeight.w600)),
                                ],
                                if (_doc!.summary != null && _doc!.summary!.isNotEmpty) ...[
                                  const SizedBox(height: 10),
                                  Text(_doc!.summary!, style: const TextStyle(fontSize: 13)),
                                ],
                                const SizedBox(height: 12),
                                FilledButton.icon(
                                  onPressed: _analyzing ? null : _analyze,
                                  style: FilledButton.styleFrom(backgroundColor: AppColors.gold),
                                  icon: const Icon(Icons.auto_awesome),
                                  label: Text(_analyzing ? 'Analyzing…' : 'AI Document Analysis (Premium+)'),
                                ),
                                if (_analysisUpgradeErr != null) ...[
                                  const SizedBox(height: 8),
                                  UpgradeBannerCard(error: _analysisUpgradeErr!),
                                ],
                                if (_analysisErr.isNotEmpty)
                                  Padding(
                                    padding: const EdgeInsets.only(top: 6),
                                    child: Text(_analysisErr, style: const TextStyle(color: AppColors.error, fontSize: 12)),
                                  ),
                                if (_analysis != null)
                                  Card(
                                    margin: const EdgeInsets.only(top: 10),
                                    child: Padding(
                                      padding: const EdgeInsets.all(14),
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            'AI Analysis (${_analysis!.amendmentStatus} · ${_analysis!.repealStatus})',
                                            style: const TextStyle(fontWeight: FontWeight.bold, color: AppColors.teal),
                                          ),
                                          const SizedBox(height: 6),
                                          Text(_analysis!.summary, style: const TextStyle(fontSize: 12, height: 1.5)),
                                        ],
                                      ),
                                    ),
                                  ),
                                const Divider(height: 24),
                                ..._doc!.chunks.map((c) => Card(
                                      margin: const EdgeInsets.only(bottom: 10),
                                      child: Padding(
                                        padding: const EdgeInsets.all(14),
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              '${c.articleRef ?? 'Passage'} · ${i18n.t('page')} ${c.pageNumber}',
                                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: AppColors.gold),
                                            ),
                                            const SizedBox(height: 6),
                                            Text(c.content, style: const TextStyle(height: 1.5)),
                                          ],
                                        ),
                                      ),
                                    )),
                                if (_doc!.relatedDocuments.isNotEmpty) ...[
                                  const Divider(height: 28),
                                  const Text('Related Legal Documents', style: TextStyle(fontWeight: FontWeight.bold, color: AppColors.navy)),
                                  const SizedBox(height: 8),
                                  ..._doc!.relatedDocuments.map((rel) => ListTile(
                                        title: Text(rel.title, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                                        subtitle: Text('${rel.documentType} · ${rel.proclamationNumber ?? ''}'),
                                        trailing: const Icon(Icons.chevron_right),
                                        onTap: () => Navigator.pushReplacement(
                                          context,
                                          MaterialPageRoute(builder: (_) => DocumentReaderScreen(documentId: rel.id)),
                                        ),
                                      )),
                                ],
                              ],
                            ),
                            Column(
                              children: [
                                Padding(
                                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                                  child: Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      OutlinedButton.icon(
                                        onPressed: _page > 1 ? () => _goToPage(_page - 1) : null,
                                        icon: const Icon(Icons.chevron_left),
                                        label: const Text('Prev'),
                                      ),
                                      Text('Page $_page of ${_doc!.pageCount > 0 ? _doc!.pageCount : 1}', style: const TextStyle(fontWeight: FontWeight.bold)),
                                      OutlinedButton.icon(
                                        onPressed: _page < (_doc!.pageCount > 0 ? _doc!.pageCount : 1) ? () => _goToPage(_page + 1) : null,
                                        icon: const Icon(Icons.chevron_right),
                                        label: const Text('Next'),
                                      ),
                                    ],
                                  ),
                                ),
                                Expanded(
                                  child: SingleChildScrollView(
                                    padding: const EdgeInsets.all(16),
                                    child: Text(_pageView?.text.isNotEmpty == true ? _pageView!.text : 'No text extracted for page $_page.', style: const TextStyle(height: 1.6)),
                                  ),
                                ),
                              ],
                            ),
                            if (_localPdfPath != null) PDFView(filePath: _localPdfPath!),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
    );
  }
}
