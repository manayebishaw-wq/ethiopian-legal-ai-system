import 'package:material_ui/material_ui.dart';
import '../models/document.dart';

class DocumentListTile extends StatelessWidget {
  final LegalDocument document;
  final VoidCallback? onTap;

  const DocumentListTile({
    super.key,
    required this.document,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    const pine = Color(0xFF14281D);
    const gold = Color(0xFFB0893F);

    return Card(
      margin: const EdgeInsets.symmetric(vertical: 5),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // ── Icon ───────────────────────────────────────────────────
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: gold.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: gold.withValues(alpha: 0.3)),
                ),
                child: const Icon(Icons.description_outlined,
                    color: gold, size: 22),
              ),
              const SizedBox(width: 14),
              // ── Text ───────────────────────────────────────────────────
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      document.title,
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: pine,
                        height: 1.35,
                      ),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 4),
                    Wrap(
                      spacing: 6,
                      children: [
                        Text(
                          document.documentType,
                          style: const TextStyle(
                              fontSize: 11,
                              color: gold,
                              fontWeight: FontWeight.w600),
                        ),
                        if (document.year != null)
                          Text(
                            '· ${document.year}',
                            style: TextStyle(
                                fontSize: 11,
                                color: pine.withValues(alpha: 0.5)),
                          ),
                        if (document.institution != null)
                          Text(
                            '· ${document.institution}',
                            style: TextStyle(
                                fontSize: 11,
                                color: pine.withValues(alpha: 0.5)),
                          ),
                      ],
                    ),
                    if (document.isDemo)
                      Container(
                        margin: const EdgeInsets.only(top: 4),
                        padding: const EdgeInsets.symmetric(
                            horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: gold.withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: const Text(
                          'DEMO',
                          style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                              color: gold),
                        ),
                      ),
                  ],
                ),
              ),
              const Icon(Icons.chevron_right, color: Color(0xFFB0893F)),
            ],
          ),
        ),
      ),
    );
  }
}
