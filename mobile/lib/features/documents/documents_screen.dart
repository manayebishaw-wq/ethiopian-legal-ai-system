import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_colors.dart';
import '../../models/document.dart';
import '../../providers/app_providers.dart';
import 'document_detail_screen.dart';

class DocumentsFeatureScreen extends ConsumerStatefulWidget {
  const DocumentsFeatureScreen({super.key});

  @override
  ConsumerState<DocumentsFeatureScreen> createState() => _DocumentsFeatureScreenState();
}

class _DocumentsFeatureScreenState extends ConsumerState<DocumentsFeatureScreen> {
  final _searchCtrl = TextEditingController();
  final _volCtrl = TextEditingController();
  String? _docType;
  String? _category;
  String? _langFilter;
  List<LegalDocument> _docs = [];
  bool _loading = true;
  String _error = '';

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    _volCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = '';
    });
    try {
      final list = await ref.read(apiServiceProvider).fetchDocuments(
            page: 1,
            pageSize: 30,
            query: _searchCtrl.text.trim(),
            documentType: _docType,
            category: _category,
            language: _langFilter,
            volume: _volCtrl.text.trim(),
          );
      if (!mounted) return;
      setState(() => _docs = list);
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final i18n = ref.watch(i18nProvider);
    final meta = ref.watch(metaProvider).valueOrNull;

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Column(
            children: [
              TextField(
                controller: _searchCtrl,
                onSubmitted: (_) => _load(),
                decoration: InputDecoration(
                  hintText: 'Filter by title, proclamation #, or institution…',
                  prefixIcon: const Icon(Icons.search),
                  suffixIcon: IconButton(
                    icon: const Icon(Icons.arrow_forward),
                    onPressed: _load,
                  ),
                ),
              ),
              const SizedBox(height: 8),
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: [
                    SizedBox(
                      width: 150,
                      child: DropdownButtonFormField<String?>(
                        initialValue: _docType,
                        isDense: true,
                        isExpanded: true,
                        decoration: const InputDecoration(labelText: 'Type'),
                        items: [
                          const DropdownMenuItem(value: null, child: Text('All', overflow: TextOverflow.ellipsis)),
                          ...(meta?.documentTypes ?? ['constitution', 'proclamation', 'laws', 'regulation', 'judgment'])
                              .map((d) => DropdownMenuItem(value: d, child: Text(d, overflow: TextOverflow.ellipsis))),
                        ],
                        onChanged: (v) {
                          setState(() => _docType = v);
                          _load();
                        },
                      ),
                    ),
                    const SizedBox(width: 8),
                    SizedBox(
                      width: 190,
                      child: DropdownButtonFormField<String?>(
                        initialValue: _category,
                        isDense: true,
                        isExpanded: true,
                        decoration: const InputDecoration(labelText: 'Category'),
                        items: [
                          const DropdownMenuItem(value: null, child: Text('All categories', overflow: TextOverflow.ellipsis)),
                          ...(meta?.categories ?? []).map((c) => DropdownMenuItem(value: c.slug, child: Text(c.nameEn, overflow: TextOverflow.ellipsis))),
                        ],
                        onChanged: (v) {
                          setState(() => _category = v);
                          _load();
                        },
                      ),
                    ),
                    const SizedBox(width: 8),
                    SizedBox(
                      width: 130,
                      child: DropdownButtonFormField<String?>(
                        initialValue: _langFilter,
                        isDense: true,
                        isExpanded: true,
                        decoration: const InputDecoration(labelText: 'Lang'),
                        items: const [
                          DropdownMenuItem(value: null, child: Text('Any')),
                          DropdownMenuItem(value: 'en', child: Text('EN')),
                          DropdownMenuItem(value: 'am', child: Text('AM')),
                          DropdownMenuItem(value: 'mul', child: Text('MUL')),
                        ],
                        onChanged: (v) {
                          setState(() => _langFilter = v);
                          _load();
                        },
                      ),
                    ),
                    const SizedBox(width: 8),
                    SizedBox(
                      width: 150,
                      child: TextField(
                        controller: _volCtrl,
                        onSubmitted: (_) => _load(),
                        decoration: const InputDecoration(labelText: 'Volume'),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: _loading
              ? const Center(child: CircularProgressIndicator())
              : _error.isNotEmpty
                  ? Center(child: Text(_error, style: const TextStyle(color: AppColors.error)))
                  : RefreshIndicator(
                      onRefresh: _load,
                      child: _docs.isEmpty
                          ? ListView(
                              padding: const EdgeInsets.all(24),
                              children: const [Center(child: Text('No matching published legal documents.'))],
                            )
                          : ListView.builder(
                              padding: const EdgeInsets.fromLTRB(16, 4, 16, 16),
                              itemCount: _docs.length,
                              itemBuilder: (context, index) {
                                final doc = _docs[index];
                                return Card(
                                  margin: const EdgeInsets.only(bottom: 10),
                                  child: ListTile(
                                    leading: const CircleAvatar(
                                      backgroundColor: AppColors.navy,
                                      child: Icon(Icons.description, color: AppColors.goldBright, size: 18),
                                    ),
                                    title: Text(doc.title, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700)),
                                    subtitle: Text(
                                      '${doc.documentType} · ${doc.proclamationNumber ?? doc.institution ?? ''} · ${doc.repealStatus} · ${doc.pageCount} ${i18n.t('page')}',
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                    ),
                                    trailing: const Icon(Icons.chevron_right),
                                    onTap: () => Navigator.push(
                                      context,
                                      MaterialPageRoute(builder: (_) => DocumentReaderScreen(documentId: doc.id)),
                                    ),
                                  ),
                                );
                              },
                            ),
                    ),
        ),
      ],
    );
  }
}
