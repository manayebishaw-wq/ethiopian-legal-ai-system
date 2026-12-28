import 'package:material_ui/material_ui.dart';
import '../core/theme/app_colors.dart';
import '../services/api_service.dart';
import '../features/billing/pricing_screen.dart';

class UpgradeBannerCard extends StatelessWidget {
  final ApiException error;
  const UpgradeBannerCard({super.key, required this.error});

  @override
  Widget build(BuildContext context) {
    final req = (error.requiredPlan ?? 'premium').replaceAll('_', ' ').toUpperCase();
    return Card(
      color: AppColors.goldBright.withValues(alpha: 0.14),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: const BorderSide(color: AppColors.gold),
      ),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.lock_outline, color: AppColors.gold, size: 18),
                const SizedBox(width: 6),
                Text(
                  error.quotaExceeded ? 'Monthly Limit Reached' : 'Upgrade Required ($req)',
                  style: const TextStyle(fontWeight: FontWeight.bold, color: AppColors.navy),
                ),
              ],
            ),
            const SizedBox(height: 6),
            Text(error.message, style: const TextStyle(fontSize: 13)),
            const SizedBox(height: 10),
            FilledButton.icon(
              onPressed: () {
                Navigator.push(context, MaterialPageRoute(builder: (_) => const PricingScreen()));
              },
              style: FilledButton.styleFrom(backgroundColor: AppColors.gold),
              icon: const Icon(Icons.upgrade),
              label: Text('Upgrade to $req'),
            ),
          ],
        ),
      ),
    );
  }
}
