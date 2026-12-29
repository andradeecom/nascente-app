import { useCallback } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, UnistylesRuntime, withUnistyles } from 'react-native-unistyles';
import {
  BottomSheetModal,
  BottomSheetBackdrop,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { hapticSelect } from '@/lib/haptics';
import { useTranslate } from '@/i18n';
import { useReaderSheet } from '@/hooks/use-reader-sheet';
import { useThemeStore } from '@/stores/theme';
import type { AiGenerateError } from '@/types';

const UniActivityIndicator = withUnistyles(ActivityIndicator, (theme) => ({ color: theme.colors.semantic.accent }));

type ExplainMode = 'explain' | 'explain_simple';

type AiExplainSheetProps = {
  visible: boolean;
  reference: string;
  promptType: ExplainMode;
  content: string | null;
  isLoading: boolean;
  error: AiGenerateError | null;
  onClose: () => void;
  onSwitchMode: (mode: ExplainMode) => void;
  onRetry: () => void;
};

export function AiExplainSheet({
  visible,
  reference,
  promptType,
  content,
  isLoading,
  error,
  onClose,
  onSwitchMode,
  onRetry,
}: AiExplainSheetProps) {
  const translate = useTranslate();
  const { top, bottom } = useSafeAreaInsets();
  const { sheetRef, onChange, onDismiss } = useReaderSheet(visible, visible ? onClose : undefined);

  const themeName = useThemeStore((s) => s.theme);
  const { colors, radius, spacing } = UnistylesRuntime.getTheme(themeName);
  const sheetBackgroundStyle = {
    backgroundColor: colors.semantic.bgPrimary,
    borderTopLeftRadius: radius.none,
    borderTopRightRadius: radius.none,
  };
  const handleIndicatorStyle = { backgroundColor: colors.semantic.bgTertiary, width: 36 };

  const segments: { key: ExplainMode; label: string }[] = [
    { key: 'explain_simple', label: translate('ai.explainSimple.label') },
    { key: 'explain', label: translate('ai.explain.label') },
  ];

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} pressBehavior="close" />
    ),
    []
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      index={1}
      stackBehavior="push"
      accessible={false}
      accessibilityLabel={null}
      accessibilityRole={null}
      topInset={top}
      enablePanDownToClose
      enableDynamicSizing={false}
      snapPoints={['55%', '93%']}
      onChange={onChange}
      onDismiss={onDismiss}
      backdropComponent={renderBackdrop}
      backgroundStyle={sheetBackgroundStyle}
      handleIndicatorStyle={handleIndicatorStyle}
    >
      <View style={styles.header}>
        <Text variant={TEXT_VARIANTS.Title3} style={styles.reference}>
          {reference}
        </Text>
        <View style={styles.segments}>
          {segments.map((segment) => (
            <Pressable
              key={segment.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: promptType === segment.key }}
              onPress={() => {
                if (segment.key !== promptType) {
                  hapticSelect();
                  onSwitchMode(segment.key);
                }
              }}
              style={[styles.segment, promptType === segment.key && styles.activeSegment]}
            >
              <Text
                variant={TEXT_VARIANTS.Label}
                color={promptType === segment.key ? TEXT_COLORS.Accent : TEXT_COLORS.TextSecondary}
              >
                {segment.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <BottomSheetScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(bottom, spacing[4]) }]}
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <View style={styles.centered}>
            <UniActivityIndicator size="large" />
            <Text variant={TEXT_VARIANTS.Body} color={TEXT_COLORS.TextSecondary} style={styles.loadingText}>
              {translate('ai.explain.loading')}
            </Text>
          </View>
        ) : error ? (
          <View style={styles.centered}>
            <Text variant={TEXT_VARIANTS.Body} color={TEXT_COLORS.Danger} style={styles.errorText}>
              {translate('ai.explain.error')}
            </Text>
            <Pressable onPress={onRetry} style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}>
              <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.Accent}>
                {translate('common.retry')}
              </Text>
            </Pressable>
          </View>
        ) : content ? (
          <Text variant={TEXT_VARIANTS.Body} style={styles.contentText}>
            {content}
          </Text>
        ) : null}
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create((theme) => ({
  header: {
    paddingHorizontal: theme.spacing[5],
    paddingTop: theme.spacing[3],
    paddingBottom: theme.spacing[3],
    gap: theme.spacing[3],
  },
  reference: {
    textAlign: 'left',
    fontFamily: theme.typography.reader.families.editorial,
  },
  segments: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.semantic.bgTertiary,
  },
  segment: {
    flex: 1,
    minHeight: theme.spacing[12],
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing[2],
    borderBottomWidth: theme.spacing[0.5],
    borderBottomColor: 'transparent',
  },
  activeSegment: { borderBottomColor: theme.colors.semantic.accent },
  scrollContent: {
    paddingHorizontal: theme.spacing[5],
    flexGrow: 1,
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing[8],
    gap: theme.spacing[3],
  },
  loadingText: {
    textAlign: 'center',
  },
  errorText: {
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[2],
    borderRadius: theme.radius.none,
    backgroundColor: theme.colors.semantic.bgSecondary,
  },
  contentText: {
    lineHeight: 26,
  },
  pressed: {
    opacity: 0.6,
  },
}));
