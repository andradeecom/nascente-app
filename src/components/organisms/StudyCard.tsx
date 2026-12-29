import { Pressable, View } from 'react-native';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { BookmarkSimpleIcon } from 'phosphor-react-native/src/icons/BookmarkSimple';
import { NotePencilIcon } from 'phosphor-react-native/src/icons/NotePencil';
import { PostHogMaskView } from 'posthog-react-native';
import { TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { useTranslate } from '@/i18n';
import { highlights } from '@/theme/colors';
import type { StudyItem } from '@/app/(tabs)/study/use-study-screen';
const Bookmark = withUnistyles(BookmarkSimpleIcon, (theme) => ({ color: theme.colors.semantic.accent }));
const Note = withUnistyles(NotePencilIcon, (theme) => ({ color: theme.colors.semantic.accent }));
export function StudyCard({ item, onPress }: { item: StudyItem; onPress?: () => void }) {
  const translate = useTranslate();
  return (
    <Pressable
      onPress={onPress}
      style={styles.row}
      accessibilityRole="button"
      accessibilityLabel={
        item.type === 'highlight' && item.color
          ? `${translate(`study.highlightColors.${item.color}`)}, ${item.reference}, ${item.text}`
          : undefined
      }
    >
      <View style={styles.reference}>
        {item.type === 'highlight' && item.color ? (
          <View style={[styles.dot, { backgroundColor: highlights[item.color] }]} />
        ) : item.type === 'bookmark' ? (
          <Bookmark size={16} />
        ) : (
          <Note size={16} />
        )}
        <Text variant={TEXT_VARIANTS.BodyEmphasis} color={TEXT_COLORS.Accent}>
          {item.reference}
        </Text>
      </View>
      {item.type === 'note' ? (
        <>
          <PostHogMaskView>
            <Text style={styles.excerpt}>{item.body}</Text>
          </PostHogMaskView>
          <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextSecondary}>
            {item.text}
          </Text>
        </>
      ) : (
        <Text style={styles.excerpt}>{item.text}</Text>
      )}
    </Pressable>
  );
}
const styles = StyleSheet.create((theme) => ({
  row: {
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[4],
    gap: theme.spacing[1],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.bgTertiary,
  },
  reference: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing[2] },
  dot: { width: 10, height: 10, borderRadius: theme.radius.full },
  excerpt: {
    fontFamily: theme.typography.reader.families.editorial,
    fontSize: theme.font.sizes.title3,
    lineHeight: theme.font.lineHeights.title3,
    fontWeight: theme.font.weights.medium,
  },
}));
