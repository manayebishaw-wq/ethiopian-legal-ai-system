import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_colors.dart';
import '../../models/billing.dart';
import '../../providers/app_providers.dart';
import '../../services/api_service.dart';

class WorkspaceScreen extends ConsumerStatefulWidget {
  const WorkspaceScreen({super.key});

  @override
  ConsumerState<WorkspaceScreen> createState() => _WorkspaceScreenState();
}

class _WorkspaceScreenState extends ConsumerState<WorkspaceScreen> {
  final _emailCtrl = TextEditingController();
  final _keyNameCtrl = TextEditingController();
  String _role = 'lawyer';
  List<OrganizationModel> _orgs = const [];
  String _msg = '';
  String _err = '';
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _emailCtrl.dispose();
    _keyNameCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _err = '';
    });
    try {
      final list = await ref.read(apiServiceProvider).fetchMyOrganizations();
      if (mounted) setState(() => _orgs = list);
    } catch (e) {
      if (mounted) setState(() => _err = e is ApiException ? e.message : e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final i18n = ref.watch(i18nProvider);
    final org = _orgs.isNotEmpty ? _orgs.first : null;

    return Scaffold(
      appBar: AppBar(title: Text(i18n.t('workspace'))),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                if (_msg.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: Text(_msg, style: const TextStyle(color: AppColors.teal, fontWeight: FontWeight.bold)),
                  ),
                if (_err.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: Text(_err, style: const TextStyle(color: AppColors.error)),
                  ),
                if (org == null)
                  const Card(
                    child: Padding(
                      padding: EdgeInsets.all(16),
                      child: Text(
                        'Subscribe to Law Firm, University, or Enterprise plan to unlock shared seats, institutional licensing, and Enterprise API keys.',
                      ),
                    ),
                  )
                else ...[
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(org.name, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppColors.navy)),
                          const SizedBox(height: 4),
                          Text('${org.orgType.toUpperCase()} · ${org.usedSeats}/${org.seatLimit} seats · ${org.privateDocumentsCount} private docs'),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          const Text('Add Team Member / Student Seat', style: TextStyle(fontWeight: FontWeight.bold)),
                          const SizedBox(height: 8),
                          TextField(controller: _emailCtrl, decoration: const InputDecoration(labelText: 'User Email')),
                          const SizedBox(height: 8),
                          DropdownButtonFormField<String>(
                            initialValue: _role,
                            isExpanded: true,
                            decoration: const InputDecoration(labelText: 'Role'),
                            items: const [
                              DropdownMenuItem(value: 'lawyer', child: Text('Lawyer')),
                              DropdownMenuItem(value: 'lecturer', child: Text('Lecturer')),
                              DropdownMenuItem(value: 'student', child: Text('Student')),
                              DropdownMenuItem(value: 'member', child: Text('Member')),
                            ],
                            onChanged: (v) => setState(() => _role = v ?? 'lawyer'),
                          ),
                          const SizedBox(height: 10),
                          FilledButton(
                            onPressed: () async {
                              try {
                                await ref.read(apiServiceProvider).addOrganizationMember(org.id, _emailCtrl.text.trim(), _role);
                                _emailCtrl.clear();
                                await _load();
                                if (mounted) setState(() => _msg = 'Member seat added.');
                              } catch (e) {
                                if (mounted) setState(() => _err = e is ApiException ? e.message : e.toString());
                              }
                            },
                            child: const Text('Add Seat'),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  ...org.members.map((m) => ListTile(
                        leading: const Icon(Icons.person_outline),
                        title: Text(m.fullName.isEmpty ? m.userEmail : m.fullName),
                        subtitle: Text('${m.userEmail} · ${m.memberRole}'),
                      )),
                  if (org.orgType == 'enterprise') ...[
                    const Divider(height: 24),
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            const Text('Generate Enterprise REST API Key', style: TextStyle(fontWeight: FontWeight.bold)),
                            const SizedBox(height: 8),
                            TextField(controller: _keyNameCtrl, decoration: const InputDecoration(labelText: 'Key Label')),
                            const SizedBox(height: 8),
                            FilledButton(
                              onPressed: () async {
                                try {
                                  final k = await ref.read(apiServiceProvider).createOrgApiKey(org.id, _keyNameCtrl.text.trim());
                                  _keyNameCtrl.clear();
                                  if (mounted) setState(() => _msg = 'New API Key: ${k['raw_key']}');
                                } catch (e) {
                                  if (mounted) setState(() => _err = e is ApiException ? e.message : e.toString());
                                }
                              },
                              child: const Text('Create API Key'),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ],
              ],
            ),
    );
  }
}
