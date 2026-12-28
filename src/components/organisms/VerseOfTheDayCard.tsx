import { View } from 'react-native';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { CaretRightIcon } from 'phosphor-react-native/src/icons/CaretRight';
import { AiActionIcon, ShareActionIcon } from '@/components/atoms/action-icons';
import { Button, Text, TEXT_VARIANTS } from '@/components/atoms';
import { BUTTON_VARIANTS } from '@/components/atoms/Button';
import { useTranslate } from '@/i18n';

const Next = withUnistyles(CaretRightIcon, (t) => ({ size: t.spacing[4], color: t.colors.semantic.onAccent }));
const Reflect = withUnistyles(AiActionIcon, (t) => ({ size: t.spacing[3], color: t.colors.semantic.accent }));
const ShareIcon = withUnistyles(ShareActionIcon, (t) => ({
  size: t.spacing[3],
  color: t.colors.semantic.textSecondary,
}));

type Props = {
  verseText: string;
  loading: boolean;
  reference: string;
  onPress: () => void;
  onRetry: () => void;
  onDevotional: () => void;
  onShare: () => void;
};

export function VerseOfTheDayCard({ verseText, loading, reference, onPress, onRetry, onDevotional, onShare }: Props) {
  const t = useTranslate();
  const actions = [
    {
      id: 'reflect',
      variant: BUTTON_VARIANTS.Ghost,
      label: t('home.reflect'),
      icon: <Reflect />,
      onPress: onDevotional,
      style: [styles.action, styles.reflect],
    },
    {
      id: 'share',
      variant: BUTTON_VARIANTS.Secondary,
      label: t('verseShare.share'),
      icon: <ShareIcon />,
      onPress: onShare,
      style: styles.action,
    },
    {
      id: 'read',
      label: t('home.read'),
      icon: <Next />,
      iconPosition: 'right' as const,
      onPress,
      style: styles.action,
    },
  ];
  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <Text variant={TEXT_VARIANTS.Label} style={styles.rubric}>
          {t('home.verseOfTheDay')}
        </Text>
        <Text variant={TEXT_VARIANTS.BodyEmphasis}>{reference}</Text>
      </View>
      {verseText ? (
        <>
          <View style={styles.rule}>
            <Text style={styles.verse}>“{verseText}”</Text>
          </View>
          <View style={styles.actions}>
            {actions.map(({ id, ...action }) => (
              <Button key={id} {...action} />
            ))}
          </View>
        </>
      ) : loading ? (
        <Text>{t('common.loading')}</Text>
      ) : (
        <>
          <Text>{t('home.verseError')}</Text>
          <Button label={t('common.retry')} onPress={onRetry} variant={BUTTON_VARIANTS.Secondary} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create((t) => ({
  section: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: t.spacing[5],
    paddingVertical: t.spacing[8],
    gap: t.spacing[6],
    borderBottomColor: t.colors.semantic.bgTertiary,
    borderBottomWidth: 1,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: t.spacing[2],
  },
  rubric: { color: t.colors.semantic.accent },
  rule: { borderLeftWidth: t.spacing[0.5], borderLeftColor: t.colors.semantic.accent, paddingLeft: t.spacing[4] },
  verse: {
    fontFamily: t.typography.reader.families.editorial,
    fontWeight: t.font.weights.semibold,
    fontSize: t.font.sizes.verse,
    lineHeight: t.font.lineHeights.verse,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: t.spacing[2],
  },
  action: { paddingHorizontal: t.spacing[3], minHeight: t.spacing[12], gap: t.spacing[1], maxWidth: '100%' },
  reflect: { marginRight: 'auto', paddingHorizontal: t.spacing[0] },
}));
