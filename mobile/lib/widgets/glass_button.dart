import 'package:material_ui/material_ui.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../core/theme/app_colors.dart';

enum ButtonVariant { primary, secondary, outline, icon }

class GlassButton extends StatefulWidget {
  final String? text;
  final IconData? icon;
  final VoidCallback onPressed;
  final ButtonVariant variant;
  final bool isLoading;
  final double? width;
  final double? height;

  const GlassButton({
    super.key,
    this.text,
    this.icon,
    required this.onPressed,
    this.variant = ButtonVariant.primary,
    this.isLoading = false,
    this.width,
    this.height,
  });

  @override
  State<GlassButton> createState() => _GlassButtonState();
}

class _GlassButtonState extends State<GlassButton> {
  bool _isPressed = false;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTapDown: (_) => setState(() => _isPressed = true),
      onTapUp: (_) {
        setState(() => _isPressed = false);
        widget.onPressed();
      },
      onTapCancel: () => setState(() => _isPressed = false),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 150),
        width: widget.width ?? (widget.variant == ButtonVariant.icon ? 56 : null),
        height: widget.height ?? 56,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(widget.variant == ButtonVariant.icon ? 28 : 16),
          gradient: _getGradient(),
          border: Border.all(
            color: _getBorderColor(),
            width: 1.5,
          ),
          boxShadow: _isPressed
              ? []
              : [
                  BoxShadow(
                    color: _getShadowColor(),
                    blurRadius: 20,
                    offset: const Offset(0, 8),
                  ),
                  if (widget.variant == ButtonVariant.primary)
                      BoxShadow(
                        color: AppColors.primaryBlue.withValues(alpha: 0.3),
                        blurRadius: 32,
                        offset: const Offset(0, 12),
                      ),
                ],
        ),
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            borderRadius: BorderRadius.circular(widget.variant == ButtonVariant.icon ? 28 : 16),
            onTap: widget.isLoading ? null : widget.onPressed,
            child: Container(
              padding: EdgeInsets.symmetric(
                horizontal: widget.variant == ButtonVariant.icon ? 0 : 24,
                vertical: 0,
              ),
              child: Center(
                child: widget.isLoading
                    ? const SizedBox(
                        width: 24,
                        height: 24,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          valueColor: AlwaysStoppedAnimation(AppColors.textPrimary),
                        ),
                      )
                    : _buildContent(),
              ),
            ),
          ),
        ),
      )
          .animate(
            onPlay: (controller) => controller.repeat(),
          )
          .shimmer(
            duration: const Duration(seconds: 2),
            color: Colors.white.withValues(alpha: 0.1),
            angle: 45,
          ),
    );
  }

  Widget _buildContent() {
    if (widget.icon != null && widget.text == null) {
      // Icon-only button
      return Icon(
        widget.icon,
        color: _getIconColor(),
        size: 24,
      );
    } else if (widget.icon != null && widget.text != null) {
      // Icon + Text button
      return Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(widget.icon, color: _getTextColor(), size: 20),
          const SizedBox(width: 8),
          Text(
            widget.text!,
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w600,
              color: _getTextColor(),
            ),
          ),
        ],
      );
    } else {
      // Text-only button
      return Text(
        widget.text ?? '',
        style: TextStyle(
          fontSize: 16,
          fontWeight: FontWeight.w600,
          color: _getTextColor(),
        ),
      );
    }
  }

  LinearGradient? _getGradient() {
    switch (widget.variant) {
      case ButtonVariant.primary:
        return const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            Color(0xFF4A90E2),
            Color(0xFF357ABD),
          ],
        );
      case ButtonVariant.secondary:
        return const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            Color(0x33FFFFFF),
            Color(0x1AFFFFFF),
          ],
        );
      case ButtonVariant.outline:
      case ButtonVariant.icon:
        return const LinearGradient(
          colors: [Color(0x0AFFFFFF), Color(0x05FFFFFF)],
        );
    }
  }

  Color _getBorderColor() {
    switch (widget.variant) {
      case ButtonVariant.primary:
        return AppColors.primaryBlue.withValues(alpha: 0.5);
      case ButtonVariant.secondary:
      case ButtonVariant.icon:
        return AppColors.glassBorder;
      case ButtonVariant.outline:
        return AppColors.primaryBlue;
    }
  }

  Color _getShadowColor() {
    switch (widget.variant) {
      case ButtonVariant.primary:
        return AppColors.primaryBlue.withValues(alpha: 0.4);
      case ButtonVariant.secondary:
      case ButtonVariant.icon:
      case ButtonVariant.outline:
        return AppColors.glassShadow;
    }
  }

  Color _getTextColor() {
    return AppColors.textPrimary;
  }

  Color _getIconColor() {
    switch (widget.variant) {
      case ButtonVariant.primary:
        return AppColors.textPrimary;
      case ButtonVariant.secondary:
      case ButtonVariant.icon:
      case ButtonVariant.outline:
        return AppColors.accentCyan;
    }
  }
}
