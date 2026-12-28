import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../core/theme/app_colors.dart';
import '../models/search_hit.dart';
import '../providers/app_providers.dart';

class ResultCard extends ConsumerWidget {
  final SearchHit hit;
  final VoidCallback? onTap;

  const ResultCard({super.key, required this.hit, this.onTap});

  String _statusLabel(String repealStatus) {
    switch (repealStatus.toLowerCase()) {
      case 'repealed':
        return 'REPEALED';
      case 'partially_repealed':
        return 'PARTIAL REPEAL';
      case 'unknown':
        return 'STATUS UNKNOWN';
      case 'draft':
        return 'DRAFT';
      default:
        return 'CURRENT';
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final i18n = ref.watch(i18nProvider);
    final pct = (hit.score.clamp(0.0, 1.0) * 100).round();

    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(18),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Wrap(
                      spacing: 6,
                      runSpacing: 4,
                      children: [
                        Chip(label: Text(hit.documentType), visualDensity: VisualDensity.compact),
                        if (hit.volumeNumber != null && hit.volumeNumber!.isNotEmpty)
                          Chip(
                            label: Text(hit.volumeNumber!, style: const TextStyle(fontSize: 11)),
                            visualDensity: VisualDensity.compact,
                          ),
                        Chip(
                          label: Text(
                            _statusLabel(hit.repealStatus),
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.bold,
                              color: hit.repealStatus == 'repealed' ? AppColors.error : AppColors.teal,
                            ),
                          ),
                          visualDensity: VisualDensity.compact,
                        ),
                      ],
                    ),
                  ),
                  Text('$pct%', style: const TextStyle(fontWeight: FontWeight.bold, color: AppColors.teal)),
                ],
              ),
              const SizedBox(height: 6),
              Text(hit.title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: AppColors.navy)),
              const SizedBox(height: 4),
              Text(hit.citation, style: const TextStyle(fontSize: 12, color: AppColors.textSecondary)),
              const SizedBox(height: 8),
              Text(hit.excerpt, maxLines: 4, overflow: TextOverflow.ellipsis),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  Text('${i18n.t('page')} ${hit.pageNumber}', style: const TextStyle(fontSize: 11, color: AppColors.gold, fontWeight: FontWeight.w600)),
                  Text('· ${hit.verificationStatus.toUpperCase()}', style: const TextStyle(fontSize: 11, color: AppColors.textSecondary)),
                ],
              ),
              if (hit.effectiveDateRule != null && hit.effectiveDateRule!.isNotEmpty) ...[
                const SizedBox(height: 4),
                Text(hit.effectiveDateRule!, style: const TextStyle(fontSize: 11, color: AppColors.teal)),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
