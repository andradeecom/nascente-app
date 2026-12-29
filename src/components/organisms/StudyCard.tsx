import { View } from 'react-native';
import { PressableScale } from 'pressto';
import { StyleSheet, UnistylesRuntime } from 'react-native-unistyles';
import { BookmarkSimpleIcon } from 'phosphor-react-native/src/icons/BookmarkSimple';
import { NotePencilIcon } from 'phosphor-react-native/src/icons/NotePencil';
import { PostHogMaskView } from 'posthog-react-native';
import { TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { useThemeStore } from '@/stores/theme';
import { highlights as HIGHLIGHT_HEX } from '@/theme/colors';
import type { StudyItem } from '@/app/(tabs)/study/use-study-screen';

type StudyCardProps = {
  item: StudyItem;
  onPress?: () => void;
};

export function StudyCard({ item, onPress }: StudyCardProps) {
  const themeName = useThemeStore((s) => s.theme);
  const theme = UnistylesRuntime.getTheme(themeName);
  const cardStyle = {
    flexDirection: 'row' as const,
    gap: theme.spacing[3],
    backgroundColor: theme.colors.semantic.bgPrimary,
    borderRadius: theme.radius.lg,
    padding: theme.spacing[4],
    ...theme.shadows.sm,
  };
  const iconAccentColor = theme.colors.semantic.accent;

  return (
    <PressableScale onPress={onPress} style={cardStyle} accessibilityRole="button">
      <View style={styles.leading}>
        {item.type === 'highlight' && item.color ? (
          <View style={[styles.colorDot, { backgroundColor: HIGHLIGHT_HEX[item.color] }]} />
        ) : item.type === 'bookmark' ? (
          <BookmarkSimpleIcon size={16} color={iconAccentColor} weight="fill" />
        ) : (
          <NotePencilIcon size={16} color={iconAccentColor} />
        )}
      </View>
      <View style={styles.cardBody}>
        <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.Accent}>
          {item.reference}
        </Text>
        {item.type === 'note' ? (
          <>
            <PostHogMaskView>
              <Text variant={TEXT_VARIANTS.Callout} numberOfLines={3}>
                {item.body}
              </Text>
            </PostHogMaskView>
            <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextTertiary} numberOfLines={1}>
              {item.text}
            </Text>
          </>
        ) : (
          <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary} numberOfLines={3}>
            {item.text}
          </Text>
        )}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create((theme) => ({
  leading: {
    width: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: theme.radius.full,
  },
  cardBody: {
    flex: 1,
    gap: theme.spacing[1],
  },
}));
