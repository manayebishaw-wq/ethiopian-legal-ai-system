# Mizan Mobile - Ethiopian Legal AI System

A beautiful Flutter mobile application with glassmorphic Neo-Tactile design for searching Ethiopian legal documents.

## Features

✨ **Stunning UI Design**
- Glassmorphic cards with blur effects
- Smooth animations and transitions
- Neo-tactile button styles with glow effects
- Dark theme optimized for readability

🎙️ **Voice Search**
- Record voice queries in Amharic or English
- Real-time voice visualization
- Automatic transcription using Whisper ASR

🔍 **Smart Search**
- Text search with filters
- Voice-activated search
- Recent search history
- Quick access categories

📱 **Features**
- Browse Ethiopian laws and regulations
- View Constitution articles
- Search commercial codes
- Access family law documents
- Read court decisions

## Technology Stack

- **Framework:** Flutter 3.x
- **State Management:** Provider
- **UI Components:** Custom glassmorphic widgets
- **Animations:** Flutter Animate
- **Backend:** FastAPI (Ethiopian Legal AI Backend)
- **Fonts:** Google Fonts (Inter) + Noto Sans Ethiopic

## Getting Started

### Prerequisites

- Flutter SDK 3.0 or higher
- Dart 3.0 or higher
- Android Studio / VS Code
- Android SDK or Xcode (for iOS)

### Installation

1. **Install dependencies:**
   ```bash
   cd mobile
   flutter pub get
   ```

2. **Configure backend URL:**
   Edit `lib/core/config/api_config.dart`:
   ```dart
   static const baseUrl = 'http://your-backend-url:8000';
   ```

3. **Run the app:**
   ```bash
   # Android
   flutter run

   # iOS
   flutter run -d ios

   # Chrome (for testing)
   flutter run -d chrome
   ```

## Project Structure

```
mobile/
├── lib/
│   ├── core/
│   │   ├── theme/          # App theme & colors
│   │   ├── config/         # API configuration
│   │   └── utils/          # Utility functions
│   ├── screens/            # App screens
│   │   ├── home_screen.dart
│   │   ├── search_screen.dart
│   │   ├── voice_search_screen.dart
│   │   └── document_viewer_screen.dart
│   ├── widgets/            # Reusable widgets
│   │   ├── glass_card.dart
│   │   ├── glass_button.dart
│   │   └── glass_text_field.dart
│   ├── services/           # API services
│   └── main.dart
├── assets/
│   ├── images/
│   ├── icons/
│   └── fonts/
└── pubspec.yaml
```

## Design System

### Colors

- **Primary Blue:** `#4A90E2`
- **Primary Purple:** `#8B5CF6`
- **Accent Cyan:** `#06B6D4`
- **Background:** `#0F172A`
- **Glass Effect:** Blur(10px) + White(10% opacity)

### Typography

- **Display:** Inter Bold 32-24px
- **Title:** Inter SemiBold 20-16px
- **Body:** Inter Regular 16-14px
- **Amharic:** Noto Sans Ethiopic

### Components

All UI components follow the Neo-Tactile glassmorphic design pattern:
- Backdrop blur effect
- Gradient borders
- Soft shadows with glow
- Smooth transitions

## Running on Devices

### Android

```bash
# Check connected devices
flutter devices

# Run on Android
flutter run
```

### iOS

```bash
# Run on iOS Simulator
flutter run -d ios

# Run on physical device
flutter run -d <device-id>
```

### Build APK

```bash
# Release build
flutter build apk --release

# Split per ABI (smaller size)
flutter build apk --split-per-abi
```

## Backend Integration

The app connects to the Ethiopian Legal AI Backend API:

**Base URL:** `http://127.0.0.1:8000/api/v1`

**Endpoints:**
- `POST /search` - Text search
- `POST /search/voice` - Voice search with audio upload
- `POST /search/answer` - Get AI-generated answers
- `GET /documents` - Browse documents
- `GET /documents/{id}` - View document details

## Voice Search Flow

1. User taps microphone button
2. App requests microphone permission
3. Recording starts with visual feedback
4. Audio is recorded in WebM/WAV format
5. File is uploaded to `/api/v1/search/voice`
6. Backend transcribes using Whisper
7. Search results are returned and displayed

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

MIT License - See LICENSE file for details

## Credits

**Design Inspiration:** Neo-Tactile UI Kit  
**Developed by:** Ethiopian Legal AI Team  
**Year:** 2024
