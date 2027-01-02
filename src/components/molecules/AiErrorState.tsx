import { Pressable, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { useTranslate, type TxKeyPath } from '@/i18n';
import { aiErrorPresentation } from '@/lib/ai-error';
import { useLocaleStore } from '@/stores/locale';
import type { AiGenerateError } from '@/types/ai';

type AiErrorStateProps = {
  error: AiGenerateError;
  fallbackKey: TxKeyPath;
  onRetry: () => void;
};

export function AiErrorState({ error, fallbackKey, onRetry }: AiErrorStateProps) {
  const translate = useTranslate();
  const locale = useLocaleStore((s) => s.locale) ?? 'pt';
  const presentation = aiErrorPresentation(error, fallbackKey, locale);

  return (
    <View style={styles.centered}>
      <Text variant={TEXT_VARIANTS.Body} color={TEXT_COLORS.Danger} style={styles.text}>
        {translate(presentation.key, presentation.options)}
      </Text>
      {presentation.canRetry ? (
        <Pressable onPress={onRetry} style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}>
          <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.Accent}>
            {translate('common.retry')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing[8],
    gap: theme.spacing[3],
  },
  text: {
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[2],
    borderRadius: theme.radius.none,
    backgroundColor: theme.colors.semantic.bgSecondary,
  },
  pressed: {
    opacity: 0.6,
  },
}));
