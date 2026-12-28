import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/app_colors.dart';
import '../../providers/app_providers.dart';
import '../../services/api_service.dart';
import '../../services/audio_service.dart';
import '../../widgets/upgrade_banner.dart';

class VoiceSearchScreen extends ConsumerStatefulWidget {
  final ValueChanged<String> onSubmitTranscript;
  const VoiceSearchScreen({super.key, required this.onSubmitTranscript});

  @override
  ConsumerState<VoiceSearchScreen> createState() => _VoiceSearchScreenState();
}

class _VoiceSearchScreenState extends ConsumerState<VoiceSearchScreen> {
  final _audio = AudioService();
  final _transcriptCtrl = TextEditingController();
  Timer? _timer;
  int _seconds = 0;
  bool _processing = false;
  String _error = '';
  ApiException? _upgradeErr;
  String _disclaimer = '';

  @override
  void dispose() {
    _timer?.cancel();
    _audio.dispose();
    _transcriptCtrl.dispose();
    super.dispose();
  }

  Future<void> _toggleRecording() async {
    final i18n = ref.read(i18nProvider);
    if (_audio.isRecording) {
      _timer?.cancel();
      final file = await _audio.stopRecording();
      setState(() {});
      if (file == null) return;
      setState(() {
        _processing = true;
        _error = '';
        _upgradeErr = null;
      });
      try {
        final res = await ref.read(apiServiceProvider).transcribeVoice(file);
        setState(() {
          _transcriptCtrl.text = res.transcript;
          _disclaimer = res.disclaimer;
        });
      } catch (e) {
        setState(() {
          if (e is ApiException && e.isUpgradeRequired) {
            _upgradeErr = e;
            _error = '';
          } else {
            _upgradeErr = null;
            _error = e is ApiException ? e.message : i18n.t('networkError');
          }
        });
      } finally {
        if (mounted) setState(() => _processing = false);
      }
    } else {
      setState(() {
        _error = '';
        _seconds = 0;
        _transcriptCtrl.clear();
      });
      final granted = await _audio.startRecording();
      if (!granted) {
        setState(() => _error = i18n.t('micPermission'));
        return;
      }
      _timer = Timer.periodic(const Duration(seconds: 1), (_) {
        if (mounted) setState(() => _seconds++);
      });
      setState(() {});
    }
  }

  Future<void> _cancel() async {
    _timer?.cancel();
    await _audio.cancelRecording();
    setState(() => _seconds = 0);
  }

  @override
  Widget build(BuildContext context) {
    final i18n = ref.watch(i18nProvider);
    final mm = (_seconds ~/ 60).toString().padLeft(2, '0');
    final ss = (_seconds % 60).toString().padLeft(2, '0');

    return Scaffold(
      appBar: AppBar(title: Text(i18n.t('voice'))),
      body: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          children: [
            const Spacer(),
            GestureDetector(
              onTap: _processing ? null : _toggleRecording,
              child: CircleAvatar(
                radius: 54,
                backgroundColor: _audio.isRecording ? AppColors.error : AppColors.navy,
                child: _processing
                    ? const CircularProgressIndicator(color: Colors.white)
                    : Icon(_audio.isRecording ? Icons.stop : Icons.mic, size: 46, color: AppColors.goldBright),
              ),
            ),
            const SizedBox(height: 16),
            Text(
              _audio.isRecording ? 'Recording $mm:$ss' : i18n.t('voice'),
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: AppColors.navy),
            ),
            if (_audio.isRecording)
              TextButton(onPressed: _cancel, child: Text(i18n.t('cancel'))),
            if (_upgradeErr != null) ...[
              const SizedBox(height: 12),
              UpgradeBannerCard(error: _upgradeErr!),
            ],
            if (_error.isNotEmpty) ...[
              const SizedBox(height: 12),
              Text(_error, style: const TextStyle(color: AppColors.error), textAlign: TextAlign.center),
            ],
            const Spacer(),
            if (_transcriptCtrl.text.isNotEmpty) ...[
              TextField(
                controller: _transcriptCtrl,
                maxLines: 3,
                decoration: const InputDecoration(labelText: 'Review Transcription'),
              ),
              if (_disclaimer.isNotEmpty) ...[
                const SizedBox(height: 6),
                Text(_disclaimer, style: const TextStyle(fontSize: 11, color: AppColors.textSecondary)),
              ],
              const SizedBox(height: 12),
              SizedBox(
                width: double.infinity,
                child: FilledButton.icon(
                  onPressed: () {
                    final txt = _transcriptCtrl.text.trim();
                    if (txt.length >= 2) {
                      Navigator.pop(context);
                      widget.onSubmitTranscript(txt);
                    }
                  },
                  icon: const Icon(Icons.search),
                  label: Text(i18n.t('search')),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
