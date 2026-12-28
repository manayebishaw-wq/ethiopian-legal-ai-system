import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_colors.dart';
import '../../models/assistant.dart';
import '../../providers/app_providers.dart';
import '../../services/api_service.dart';
import '../../widgets/upgrade_banner.dart';
import '../documents/document_detail_screen.dart';
import '../voice_search/voice_search_screen.dart';

class AssistantFeatureScreen extends ConsumerStatefulWidget {
  const AssistantFeatureScreen({super.key});

  @override
  ConsumerState<AssistantFeatureScreen> createState() => _AssistantFeatureScreenState();
}

class _AssistantFeatureScreenState extends ConsumerState<AssistantFeatureScreen> {
  final _ctrl = TextEditingController();
  final List<Map<String, dynamic>> _messages = [];
  String? _convId;
  bool _loading = false;
  int? _speakingIdx;
  ApiException? _upgradeErr;

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  Future<void> _ask([String? override]) async {
    final q = (override ?? _ctrl.text).trim();
    if (q.length < 2 || _loading) return;
    setState(() {
      _messages.add({'role': 'user', 'text': q});
      _loading = true;
      _upgradeErr = null;
      _ctrl.clear();
    });
    try {
      final lang = ref.read(localeProvider);
      final AssistantAnswer res = await ref.read(apiServiceProvider).askAssistant(q, conversationId: _convId, language: lang);
      if (!mounted) return;
      _convId = res.conversationId;
      setState(() {
        _messages.add({
          'role': 'assistant',
          'text': res.answer,
          'disclaimer': res.disclaimer,
          'language': res.detectedLanguage,
          'insufficient': res.insufficientEvidence,
          'missingEvidence': res.missingEvidence,
          'citations': res.citations,
        });
      });
    } catch (e) {
      if (mounted) {
        if (e is ApiException && e.isUpgradeRequired) {
          setState(() => _upgradeErr = e);
        } else {
          setState(() => _messages.add({'role': 'assistant', 'text': 'Error: $e', 'citations': <CitationItem>[]}));
        }
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _speakMessage(int idx, String text, String lang) async {
    final tts = ref.read(ttsServiceProvider);
    if (_speakingIdx == idx) {
      await tts.stop();
      if (mounted) setState(() => _speakingIdx = null);
      return;
    }
    setState(() => _speakingIdx = idx);
    await tts.speak(text, language: lang);
    if (mounted) setState(() => _speakingIdx = null);
  }

  Future<void> _openConversationsSheet() async {
    final api = ref.read(apiServiceProvider);
    List<ConversationSummary> convs = const [];
    try {
      convs = await api.fetchConversations();
    } catch (_) {}
    if (!mounted) return;
    await showModalBottomSheet<void>(
      context: context,
      builder: (ctx) => ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Saved Research Sessions', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
              TextButton.icon(
                onPressed: () {
                  Navigator.pop(ctx);
                  setState(() {
                    _convId = null;
                    _messages.clear();
                  });
                },
                icon: const Icon(Icons.add),
                label: const Text('New Session'),
              ),
            ],
          ),
          if (convs.isEmpty)
            const Padding(
              padding: EdgeInsets.all(16),
              child: Text('Sign in to persist and resume multi-turn legal conversations.'),
            ),
          ...convs.map((c) => ListTile(
                title: Text(c.title, maxLines: 1, overflow: TextOverflow.ellipsis),
                subtitle: Text('${c.language.toUpperCase()} · ${c.messageCount} messages'),
                trailing: IconButton(
                  icon: const Icon(Icons.delete_outline, color: AppColors.error),
                  onPressed: () async {
                    await api.deleteConversation(c.id);
                    if (ctx.mounted) Navigator.pop(ctx);
                  },
                ),
                onTap: () async {
                  Navigator.pop(ctx);
                  final detail = await api.fetchConversationDetail(c.id);
                  final msgs = (detail['messages'] as List<dynamic>? ?? []);
                  if (!mounted) return;
                  setState(() {
                    _convId = c.id;
                    _messages
                      ..clear()
                      ..addAll(msgs.map((m) {
                        final rawCits = (m['citations_json'] as List<dynamic>? ?? []);
                        return {
                          'role': m['role'],
                          'text': m['content'],
                          'language': m['language'] ?? 'en',
                          'insufficient': m['insufficient_evidence'] ?? false,
                          'citations': rawCits.map((x) => CitationItem.fromJson(x as Map<String, dynamic>)).toList(),
                        };
                      }));
                  });
                },
              )),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final i18n = ref.watch(i18nProvider);
    final auth = ref.watch(authProvider);

    return Column(
      children: [
        Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          color: AppColors.gold.withValues(alpha: 0.12),
          child: Row(
            children: [
              Expanded(child: Text(i18n.t('disclaimer'), style: const TextStyle(fontSize: 11, color: AppColors.navy))),
              if (auth.isLoggedIn)
                IconButton(
                  tooltip: 'Sessions',
                  onPressed: _openConversationsSheet,
                  icon: const Icon(Icons.history, size: 20, color: AppColors.navy),
                ),
              IconButton(
                tooltip: 'New Session',
                onPressed: () => setState(() {
                  _convId = null;
                  _messages.clear();
                }),
                icon: const Icon(Icons.add_comment_outlined, size: 20, color: AppColors.navy),
              ),
            ],
          ),
        ),
        Expanded(
          child: _messages.isEmpty
              ? ListView(
                  padding: const EdgeInsets.all(20),
                  children: [
                    const Text('Ask Grounded Ethiopian Legal Assistant', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: AppColors.navy)),
                    const SizedBox(height: 8),
                    ...[
                      'How does the Federal Negarit Gazeta catalogue proclamations?',
                      'What must a reader verify before citing a court judgment?',
                      'አዋጅ በፌዴራል ነጋሪት ጋዜጣ እንዴት ይመዘገባል?',
                    ].map((sample) => Padding(
                          padding: const EdgeInsets.only(bottom: 8),
                          child: OutlinedButton(
                            onPressed: () => _ask(sample),
                            child: Text(sample, textAlign: TextAlign.left),
                          ),
                        )),
                  ],
                )
              : ListView.builder(
                  padding: const EdgeInsets.all(14),
                  itemCount: _messages.length,
                  itemBuilder: (context, idx) {
                    final m = _messages[idx];
                    final isUser = m['role'] == 'user';
                    final citations = (m['citations'] as List<CitationItem>?) ?? [];
                    final insufficient = m['insufficient'] == true;
                    final missing = m['missingEvidence'] as String?;
                    final text = m['text'] as String;
                    final msgLang = m['language'] as String? ?? 'en';

                    return Align(
                      alignment: isUser ? Alignment.centerRight : Alignment.centerLeft,
                      child: Card(
                        color: isUser ? AppColors.navy : Colors.white,
                        margin: const EdgeInsets.only(bottom: 10),
                        child: Padding(
                          padding: const EdgeInsets.all(14),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              if (!isUser)
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    if (insufficient)
                                      const Chip(label: Text('Insufficient Evidence', style: TextStyle(fontSize: 10)), visualDensity: VisualDensity.compact)
                                    else
                                      const Text('Grounded RAG', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: AppColors.teal)),
                                    IconButton(
                                      tooltip: _speakingIdx == idx ? i18n.t('stopSpeaking') : i18n.t('speakAnswer'),
                                      icon: Icon(_speakingIdx == idx ? Icons.stop_circle : Icons.volume_up_outlined, color: AppColors.gold, size: 20),
                                      onPressed: () => _speakMessage(idx, text, msgLang),
                                    ),
                                  ],
                                ),
                              Text(text, style: TextStyle(color: isUser ? Colors.white : AppColors.textPrimary)),
                              if (missing != null && missing.isNotEmpty) ...[
                                const SizedBox(height: 8),
                                Text('Evidence Gap: $missing', style: const TextStyle(fontSize: 11, color: AppColors.gold)),
                              ],
                              if (citations.isNotEmpty) ...[
                                const Divider(height: 18),
                                ...citations.map((c) => TextButton.icon(
                                      onPressed: () => Navigator.push(
                                        context,
                                        MaterialPageRoute(builder: (_) => DocumentReaderScreen(documentId: c.documentId)),
                                      ),
                                      icon: const Icon(Icons.article, size: 16),
                                      label: Text(
                                        '${c.title} (${c.articleNumber ?? 'p. ${c.pageNumber}'}) [${c.repealStatus}]',
                                        style: const TextStyle(fontSize: 12),
                                      ),
                                    )),
                              ],
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),
        ),
        if (_loading) const LinearProgressIndicator(),
        if (_upgradeErr != null)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12),
            child: UpgradeBannerCard(error: _upgradeErr!),
          ),
        Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            children: [
              IconButton(
                tooltip: i18n.t('voice'),
                icon: const Icon(Icons.mic, color: AppColors.gold),
                onPressed: () {
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => VoiceSearchScreen(
                        onSubmitTranscript: (t) => _ask(t),
                      ),
                    ),
                  );
                },
              ),
              Expanded(
                child: TextField(
                  controller: _ctrl,
                  decoration: InputDecoration(hintText: i18n.t('askHint')),
                  onSubmitted: (_) => _ask(),
                ),
              ),
              const SizedBox(width: 8),
              IconButton.filled(
                onPressed: () => _ask(),
                style: IconButton.styleFrom(backgroundColor: AppColors.navy),
                icon: const Icon(Icons.send, color: Colors.white),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
