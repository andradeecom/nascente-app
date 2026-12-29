import { Pressable, View } from 'react-native';
import { StyleSheet, UnistylesRuntime, withUnistyles } from 'react-native-unistyles';
import { CheckIcon } from 'phosphor-react-native/src/icons/Check';
import { CaretRightIcon } from 'phosphor-react-native/src/icons/CaretRight';
import { TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { useTranslate } from '@/i18n';
import { hapticConfirm } from '@/lib/haptics';
import { useThemeStore } from '@/stores/theme';
import type { PlanDayGroup } from '@/types/reading-plans';

const ThemedChevronRight = withUnistyles(CaretRightIcon, (theme) => ({ color: theme.colors.semantic.textTertiary }));

type PlanDayRowProps = {
  item: PlanDayGroup;
  isEnrolled: boolean;
  markingDay: number | null;
  onToggleComplete: (day: PlanDayGroup) => void;
  onOpenReading: (day: PlanDayGroup) => void;
};

export function PlanDayRow({ item, isEnrolled, markingDay, onToggleComplete, onOpenReading }: PlanDayRowProps) {
  const translate = useTranslate();
  const themeName = useThemeStore((s) => s.theme);
  const theme = UnistylesRuntime.getTheme(themeName);
  const dayRowStyle = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.semantic.bgTertiary,
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[3],
  };
  const checkStyle = {
    width: 28,
    height: 28,
    borderRadius: theme.radius.full,
    borderWidth: 2,
    borderColor: item.completed ? theme.colors.semantic.accent : theme.colors.semantic.bgTertiary,
    backgroundColor: item.completed ? theme.colors.semantic.accent : undefined,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };
  const checkDoneIconColor = theme.colors.semantic.bgPrimary;

  return (
    <View style={dayRowStyle}>
      {isEnrolled ? (
        <Pressable
          onPress={() => {
            hapticConfirm();
            onToggleComplete(item);
          }}
          disabled={item.completed || markingDay === item.day}
          hitSlop={8}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: item.completed }}
          style={checkStyle}
        >
          {item.completed ? <CheckIcon size={16} color={checkDoneIconColor} weight="bold" /> : null}
        </Pressable>
      ) : (
        <View style={styles.dayBadge}>
          <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.Accent} style={styles.dayBadgeText}>
            {item.day}
          </Text>
        </View>
      )}

      <Pressable onPress={() => onOpenReading(item)} accessibilityRole="button" style={styles.reading}>
        <View style={styles.dayBody}>
          <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextTertiary}>
            {translate('plans.day', { count: item.day })}
          </Text>
          <Text variant={TEXT_VARIANTS.Body} numberOfLines={1}>
            {item.label}
          </Text>
        </View>

        <ThemedChevronRight size={18} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  reading: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: theme.spacing[3], minHeight: theme.spacing[12] },
  dayBadge: {
    width: 28,
    height: 28,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.semantic.accentSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBadgeText: {
    fontWeight: theme.font.weights.semibold,
  },
  dayBody: {
    flex: 1,
    gap: theme.spacing[0.5],
  },
}));
