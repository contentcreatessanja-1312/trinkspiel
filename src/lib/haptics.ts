import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { useSettings } from '@/store/settings';

export type HapticKind = 'tap' | 'success' | 'warn' | 'alarm';

const WEB_PATTERN: Record<HapticKind, number | number[]> = { tap: 8, success: [20, 40, 30], warn: [40, 60, 40], alarm: [200, 80, 200] };

/** Kurzes Vibrationsfeedback: echt auf iPhone/Android in der App (Capacitor), im Browser nur wo `vibrate` existiert (nicht Safari). */
export function haptic(kind: HapticKind = 'tap'): void {
  if (!useSettings.getState().haptics) return;
  try {
    if (Capacitor.isNativePlatform()) {
      if (kind === 'tap') void Haptics.impact({ style: ImpactStyle.Light });
      else void Haptics.notification({ type: kind === 'success' ? NotificationType.Success : NotificationType.Warning });
    } else {
      navigator.vibrate?.(WEB_PATTERN[kind]);
    }
  } catch {
    /* nicht unterstützt */
  }
}
