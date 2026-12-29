import type { ComponentRef, Ref } from 'react';
import { Pressable, View } from 'react-native';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { CaretDownIcon } from 'phosphor-react-native/src/icons/CaretDown';
import { TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { useTranslate } from '@/i18n';
import { TRANSLATIONS, type TranslationId } from '@/types/bible';

const ThemedCaretDown = withUnistyles(CaretDownIcon, (theme) => ({ color: theme.colors.semantic.accent }));

type ReaderHeaderProps = {
  bookName: string | undefined;
  chapter: number;
  translationId: TranslationId;
  bookButtonRef?: Ref<ComponentRef<typeof View>>;
  onBookPress: () => void;
  onTranslationPress: () => void;
};

export function ReaderHeader({
  bookName,
  chapter,
  translationId,
  bookButtonRef,
  onBookPress,
  onTranslationPress,
}: ReaderHeaderProps) {
  const t = useTranslate();
  const translation = TRANSLATIONS[translationId];
  const reference = `${bookName ?? '…'} ${chapter}`;

  return (
    <View style={styles.header}>
      <Pressable
        ref={bookButtonRef}
        accessibilityRole="button"
        testID="reader-book-chapter"
        accessibilityLabel={reference}
        accessibilityHint={t('reader.chooseBook')}
        onPress={onBookPress}
        style={styles.bookButton}
      >
        <Text variant={TEXT_VARIANTS.Title2} style={styles.bookTitle}>
          {reference}
        </Text>
        <ThemedCaretDown size={16} />
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={translation.label}
        accessibilityHint={t('reader.translation')}
        onPress={onTranslationPress}
        style={styles.translationButton}
      >
        <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.Accent} style={styles.translationLabel}>
          {translation.shortLabel}
        </Text>
        <ThemedCaretDown size={16} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginHorizontal: theme.spacing[5],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.semantic.bgTertiary,
  },
  bookButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[2],
    minHeight: theme.spacing[12],
    paddingVertical: theme.spacing[2],
    paddingRight: theme.spacing[3],
  },
  bookTitle: {
    flexShrink: 1,
    fontFamily: theme.typography.reader.families.editorial,
  },
  translationButton: {
    maxWidth: '40%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[1],
    paddingLeft: theme.spacing[3],
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: theme.colors.semantic.bgTertiary,
  },
  translationLabel: { flexShrink: 1 },
}));
