import * as Haptics from 'expo-haptics';

export function hapticSelect(): void {
  void Haptics.selectionAsync();
}

export function hapticConfirm(): void {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
}

export function hapticSuccess(): void {
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}

export function hapticWarning(): void {
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
}
