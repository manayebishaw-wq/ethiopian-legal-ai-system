import 'package:flutter_tts/flutter_tts.dart';

/// On-device Amharic and English Text-to-Speech helper for voice output of legal answers.
class TtsService {
  final FlutterTts _tts = FlutterTts();
  bool _speaking = false;

  bool get isSpeaking => _speaking;

  Future<void> speak(String text, {String language = 'en'}) async {
    final clean = text.trim();
    if (clean.isEmpty) return;
    try {
      await _tts.stop();
      final locale = language == 'am' ? 'am-ET' : 'en-US';
      try {
        await _tts.setLanguage(locale);
      } catch (_) {
        await _tts.setLanguage('en-US');
      }
      await _tts.setSpeechRate(0.48);
      _speaking = true;
      await _tts.speak(clean.length > 1500 ? clean.substring(0, 1500) : clean);
    } catch (_) {
      _speaking = false;
    }
  }

  Future<void> stop() async {
    try {
      await _tts.stop();
    } catch (_) {}
    _speaking = false;
  }
}
