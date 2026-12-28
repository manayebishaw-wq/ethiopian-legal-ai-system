# System Requirements & Scope

## Target Users
- Ethiopian lawyers, advocates, and judges
- Law students and university researchers
- Government institutions and regulatory agencies
- Citizens seeking accessible legal information in Amharic and English

## Functional Requirements Implemented
1. Public responsive web portal with animated Lady Justice hero frame, bilingual EN/AM switcher, category browser, live stats, document catalog, court case search, grounded AI assistant, and contact form.
2. Secure authentication with Argon2id hashing, rotating refresh tokens, HTTP-only cookies, password reset, and 5-role RBAC.
3. User dashboard with recent searches, bookmarks, AI conversation history, profile, and settings.
4. Admin document lifecycle (`pending` -> `uploaded` -> `processing` -> `ocr_completed` -> `indexed` -> `needs_review` / `published` / `failed`), OCR monitoring, verification gates, court case import, and audit logs.
5. Cross-platform Flutter mobile application using Riverpod, Dio, Secure Storage, Material 3, voice recording, and PDF/article viewing.

## Non-Functional & Security Requirements
- No fabricated legal provisions, court decisions, citations, or fake dashboard statistics.
- Untrusted OCR text is sanitized against prompt-injection attempts before RAG synthesis.
- Failed or unverified documents cannot be auto-published.
- All configuration secrets are managed through environment variables (`.env`).
