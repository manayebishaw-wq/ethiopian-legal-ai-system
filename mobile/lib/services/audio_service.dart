import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:record/record.dart';

/// Wraps the `record` package for voice-to-search recording.
class AudioService extends ChangeNotifier {
  final AudioRecorder _recorder = AudioRecorder();
  bool _recording = false;
  String? _lastPath;

  bool get isRecording => _recording;
  String? get lastRecordingPath => _lastPath;

  /// Request microphone permission. Returns true if granted.
  Future<bool> requestPermission() async {
    final status = await Permission.microphone.request();
    return status == PermissionStatus.granted;
  }

  /// Start recording. Returns false if permission is denied.
  Future<bool> startRecording() async {
    if (!await requestPermission()) return false;
    final dir = await getTemporaryDirectory();
    final path = '${dir.path}/mizan_query.m4a';
    await _recorder.start(
      const RecordConfig(
        encoder: AudioEncoder.aacLc,
        bitRate: 64000,
        sampleRate: 16000,
        numChannels: 1,
      ),
      path: path,
    );
    _recording = true;
    _lastPath = path;
    notifyListeners();
    return true;
  }

  /// Stop recording and return the recorded [File], or null on error.
  Future<File?> stopRecording() async {
    try {
      final path = await _recorder.stop();
      _recording = false;
      notifyListeners();
      if (path != null && File(path).existsSync()) {
        return File(path);
      }
    } catch (e) {
      _recording = false;
      notifyListeners();
    }
    return null;
  }

  /// Cancel any active recording without saving.
  Future<void> cancelRecording() async {
    await _recorder.cancel();
    _recording = false;
    notifyListeners();
  }

  @override
  void dispose() {
    _recorder.dispose();
    super.dispose();
  }
}
