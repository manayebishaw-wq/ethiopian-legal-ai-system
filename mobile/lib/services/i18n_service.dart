import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

class I18nService extends ChangeNotifier {
  static const _key = 'mizan_locale';

  String _locale = 'en';
  bool _ready = false;

  String get locale => _locale;
  bool get isAmharic => _locale == 'am';
  bool get isReady => _ready;

  I18nService() {
    _load();
  }

  Future<void> _load() async {
    final prefs = await SharedPreferences.getInstance();
    _locale = prefs.getString(_key) ?? 'en';
    _ready = true;
    notifyListeners();
  }

  Future<void> setLocale(String locale) async {
    _locale = locale;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_key, locale);
    notifyListeners();
  }

  String t(String key) {
    final dict = isAmharic ? _am : _en;
    return dict[key] ?? _en[key] ?? key;
  }

  static const Map<String, String> _en = {
    'appName': 'Mizan',
    'product': 'AI-Powered Ethiopian Legal Document Search',
    'search': 'Search legal documents…',
    'searchHint': 'e.g. proclamation, article, court judgment',
    'voice': 'Voice Search',
    'stopRecording': 'Stop Recording',
    'results': 'Search Results',
    'noResults': 'No results found. Try different keywords.',
    'brief': 'Get AI Brief',
    'briefLabel': 'AI-Generated Brief',
    'transcript': 'Transcribed',
    'lowConfidence': 'Low confidence — results may not be accurate',
    'demo': 'Showing demo documents. Upload real documents via the web admin panel.',
    'recent': 'Recent Documents',
    'documents': 'Documents',
    'login': 'Sign In',
    'logout': 'Sign Out',
    'email': 'Email address',
    'password': 'Password',
    'loginBtn': 'Sign In',
    'loginFail': 'Sign-in failed. Check your credentials.',
    'admin': 'Admin',
    'docType': 'Type',
    'institution': 'Institution',
    'language': 'Language',
    'yearFrom': 'Year from',
    'yearTo': 'Year to',
    'allTypes': 'All types',
    'allInstitutions': 'All institutions',
    'allLanguages': 'All languages',
    'page': 'Page',
    'article': 'Article',
    'score': 'Relevance',
    'download': 'Download / View',
    'summary': 'Summary',
    'chunks': 'Text Passages',
    'back': 'Back',
    'filters': 'Filters',
    'clearFilters': 'Clear',
    'micPermission': 'Microphone permission denied. Please enable it in device settings.',
    'recordingError': 'Could not start recording.',
    'networkError': 'Network error. Check your connection.',
    'loading': 'Loading…',
    'searching': 'Searching…',
  };

  static const Map<String, String> _am = {
    'appName': 'ሚዛን',
    'product': 'AI-ሞሰናዊ የኢትዮጵያ ሕጋዊ ሰነድ ፍለጋ',
    'search': 'ሕጋዊ ሰነዶችን ፈልጉ…',
    'searchHint': 'ለምሳሌ፦ አዋጅ፣ አንቀጽ፣ የፍርድ ቤት ወሳኔ',
    'voice': 'ድምጽ ፍለጋ',
    'stopRecording': 'ቀረጻ አቁም',
    'results': 'የፍለጋ ውጤቶች',
    'noResults': 'ምንም ውጤት አልተገኘም። ሌሎች ቃላት ሞክሩ።',
    'brief': 'AI ማጠቃለያ',
    'briefLabel': 'AI ያዘጋጀው ማጠቃለያ',
    'transcript': 'ተቀዳ',
    'lowConfidence': 'ዝቅተኛ እርግጠኝነት — ውጤቶቹ ትክክለኛ ላይሆኑ ይችላሉ',
    'demo': 'ናሙና ሰነዶችን እያሳየ ነው። ትክክለኛ ሰነዶችን በድር አስተዳዳሪ ፓነል ይጫኑ።',
    'recent': 'የቅርብ ሰነዶች',
    'documents': 'ሰነዶች',
    'login': 'ግባ',
    'logout': 'ውጣ',
    'email': 'ኢሜይል አድራሻ',
    'password': 'የይለፍ ቃል',
    'loginBtn': 'ግባ',
    'loginFail': 'መግባት አልተሳካም። ምስክርነቶችዎን ያረጋግጡ።',
    'admin': 'አስተዳዳሪ',
    'docType': 'ዓይነት',
    'institution': 'ተቋም',
    'language': 'ቋንቋ',
    'yearFrom': 'ዓ.ም ጀምሮ',
    'yearTo': 'ዓ.ም ድረስ',
    'allTypes': 'ሁሉም ዓይነቶች',
    'allInstitutions': 'ሁሉም ተቋማት',
    'allLanguages': 'ሁሉም ቋንቋዎች',
    'page': 'ገጽ',
    'article': 'አንቀጽ',
    'score': 'ተዛምዶ',
    'download': 'አውርድ / ተመልከት',
    'summary': 'ማጠቃለያ',
    'chunks': 'የጽሑፍ ቅንጥቦች',
    'back': 'ተመለስ',
    'filters': 'ማጣሪያዎች',
    'clearFilters': 'አጽዳ',
    'micPermission': 'የማይክሮፎን ፈቃድ ተከልክሏል። በመሳሪያ ቅንብሮች ውስጥ ያነቃቁ።',
    'recordingError': 'ቀረጻ መጀመር አልተሳካም።',
    'networkError': 'የኔትወርክ ስህተት። ግንኙነቶን ያረጋግጡ።',
    'loading': 'በመጫን ላይ…',
    'searching': 'በፍለጋ ላይ…',
  };
}
