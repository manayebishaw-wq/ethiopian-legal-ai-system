import 'dart:io';
import 'package:file_picker/file_picker.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_colors.dart';
import '../../models/document.dart';
import '../../providers/app_providers.dart';
import '../documents/document_detail_screen.dart';

class AdminOcrScreen extends ConsumerStatefulWidget {
  const AdminOcrScreen({super.key});

  @override
  ConsumerState<AdminOcrScreen> createState() => _AdminOcrScreenState();
}

class _AdminOcrScreenState extends ConsumerState<AdminOcrScreen> {
  final _titleCtrl = TextEditingController();
  final _procCtrl = TextEditingController();
  final _volCtrl = TextEditingController();
  String? _docType;
  String? _lang;
  File? _pickedFile;
  bool _autoPush = false;
  bool _busy = false;
  String _msg = '';
  String _err = '';
  List<LegalDocument> _docs = [];
  List<Map<String, dynamic>> _payments = [];
  DocumentDetail? _preview;

  @override
  void initState() {
    super.initState();
    _loadDocs();
  }

  @override
  void dispose() {
    _titleCtrl.dispose();
    _procCtrl.dispose();
    _volCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadDocs() async {
    try {
      final api = ref.read(apiServiceProvider);
      final list = await api.fetchAdminDocuments();
      final pays = await api.fetchAdminPayments();
      if (mounted) {
        setState(() {
          _docs = list;
          _payments = pays;
        });
      }
    } catch (_) {}
  }

  Future<void> _pickFile() async {
    final res = await FilePicker.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['pdf', 'txt', 'md', 'png', 'jpg', 'jpeg', 'tif', 'tiff'],
    );
    if (res != null && res.files.single.path != null) {
      setState(() => _pickedFile = File(res.files.single.path!));
    }
  }

  Future<void> _uploadAndOcr() async {
    if (_pickedFile == null) {
      setState(() => _err = 'Select a PDF, image scan, or text file first.');
      return;
    }
    setState(() {
      _busy = true;
      _err = '';
      _msg = '';
    });
    try {
      final detail = await ref.read(apiServiceProvider).uploadDocumentForOcr(
            file: _pickedFile!,
            title: _titleCtrl.text,
            proclamationNumber: _procCtrl.text,
            volumeNumber: _volCtrl.text,
            documentType: _docType,
            language: _lang,
            publish: _autoPush,
          );
      if (!mounted) return;
      setState(() {
        _preview = detail;
        _pickedFile = null;
        _msg = 'OCR extracted ${detail.chunks.length} passage(s) (${detail.status}).';
      });
      await _loadDocs();
    } catch (e) {
      if (mounted) setState(() => _err = e.toString());
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _pushLive(String id, {String? repealStatus}) async {
    setState(() {
      _busy = true;
      _err = '';
    });
    try {
      final api = ref.read(apiServiceProvider);
      if (repealStatus != null) {
        await api.updateDocumentStatus(id, repealStatus: repealStatus);
      }
      final updated = await api.verifyAndPushDocument(id, verificationStatus: 'verified', publish: true);
      if (!mounted) return;
      setState(() {
        _msg = 'Pushed "${updated.title}" live to users.';
      });
      await _loadDocs();
    } catch (e) {
      if (mounted) setState(() => _err = e.toString());
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final i18n = ref.watch(i18nProvider);
    return Scaffold(
      appBar: AppBar(title: Text(i18n.t('adminOcr'))),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text('Load Document & Run AI OCR', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppColors.navy)),
                  const SizedBox(height: 10),
                  OutlinedButton.icon(
                    onPressed: _pickFile,
                    icon: const Icon(Icons.upload_file),
                    label: Text(_pickedFile == null ? 'Pick PDF / Scan Image' : _pickedFile!.path.split(Platform.pathSeparator).last),
                  ),
                  const SizedBox(height: 8),
                  TextField(controller: _titleCtrl, decoration: const InputDecoration(labelText: 'Title (auto-detected if blank)')),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(child: TextField(controller: _procCtrl, decoration: const InputDecoration(labelText: 'Proc. No.'))),
                      const SizedBox(width: 8),
                      Expanded(child: TextField(controller: _volCtrl, decoration: const InputDecoration(labelText: 'Volume'))),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: DropdownButtonFormField<String?>(
                          initialValue: _docType,
                          isExpanded: true,
                          decoration: const InputDecoration(labelText: 'Type'),
                          items: const [
                            DropdownMenuItem(value: null, child: Text('Auto')),
                            DropdownMenuItem(value: 'proclamation', child: Text('Proclamation')),
                            DropdownMenuItem(value: 'laws', child: Text('Code / Laws')),
                            DropdownMenuItem(value: 'judgment', child: Text('Cassation Judgment')),
                          ],
                          onChanged: (v) => setState(() => _docType = v),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: DropdownButtonFormField<String?>(
                          initialValue: _lang,
                          isExpanded: true,
                          decoration: const InputDecoration(labelText: 'Language'),
                          items: const [
                            DropdownMenuItem(value: null, child: Text('Auto')),
                            DropdownMenuItem(value: 'en', child: Text('English')),
                            DropdownMenuItem(value: 'am', child: Text('Amharic')),
                          ],
                          onChanged: (v) => setState(() => _lang = v),
                        ),
                      ),
                    ],
                  ),
                  SwitchListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Auto-push live if OCR passes', style: TextStyle(fontSize: 13)),
                    value: _autoPush,
                    onChanged: (v) => setState(() => _autoPush = v),
                  ),
                  FilledButton(
                    onPressed: _busy ? null : _uploadAndOcr,
                    child: Text(_busy ? 'Running OCR…' : 'Upload & Recognize by AI OCR'),
                  ),
                  if (_msg.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: Text(_msg, style: const TextStyle(color: AppColors.teal))),
                  if (_err.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: Text(_err, style: const TextStyle(color: AppColors.error))),
                ],
              ),
            ),
          ),
          if (_preview != null) ...[
            const SizedBox(height: 12),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('OCR Preview: ${_preview!.title}', style: const TextStyle(fontWeight: FontWeight.bold)),
                    Text('Method: ${_preview!.extractionMethod ?? 'auto'} · Pages: ${_preview!.pageCount} · Passages: ${_preview!.chunks.length}'),
                    const SizedBox(height: 8),
                    if (_preview!.chunks.isNotEmpty) Text(_preview!.chunks.first.content, maxLines: 5, overflow: TextOverflow.ellipsis),
                    const SizedBox(height: 10),
                    if (_preview!.status != 'published')
                      FilledButton.icon(
                        onPressed: () => _pushLive(_preview!.id, repealStatus: 'current'),
                        icon: const Icon(Icons.send),
                        label: const Text('Verify as Current & Push Live'),
                      ),
                  ],
                ),
              ),
            ),
          ],
          const SizedBox(height: 14),
          const Text('Admin Document Review & Push Queue', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppColors.navy)),
          const SizedBox(height: 8),
          ..._docs.map((d) => Card(
                margin: const EdgeInsets.only(bottom: 10),
                child: ListTile(
                  title: Text(d.title, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.bold)),
                  subtitle: Text('${d.status} · ${d.repealStatus} · ${d.extractionMethod ?? 'indexed'}'),
                  trailing: d.status != 'published' && d.status != 'failed'
                      ? FilledButton(
                          onPressed: () => _pushLive(d.id),
                          child: const Text('Push'),
                        )
                      : IconButton(
                          icon: const Icon(Icons.open_in_new),
                          onPressed: () => Navigator.push(
                            context,
                            MaterialPageRoute(builder: (_) => DocumentReaderScreen(documentId: d.id)),
                          ),
                        ),
                ),
              )),
          const SizedBox(height: 16),
          const Text('Payments & Telebirr / Chapa Approvals', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppColors.navy)),
          const SizedBox(height: 8),
          if (_payments.isEmpty)
            const Card(child: Padding(padding: EdgeInsets.all(14), child: Text('No payment records yet.')))
          else
            ..._payments.map((p) => Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: ListTile(
                    title: Text('${p['tx_ref']} · ${p['plan_name'] ?? p['plan_code']}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                    subtitle: Text('${p['provider']} · ${p['amount']} ${p['currency']} · ${p['status']}'),
                    trailing: p['status'] != 'paid'
                        ? FilledButton(
                            onPressed: () async {
                              await ref.read(apiServiceProvider).approveAdminPayment(p['id'].toString());
                              await _loadDocs();
                            },
                            child: const Text('Approve'),
                          )
                        : const Icon(Icons.check_circle, color: AppColors.teal),
                  ),
                )),
        ],
      ),
    );
  }
}
