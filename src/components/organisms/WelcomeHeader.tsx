import { View } from 'react-native';
import { CheckCircleIcon } from 'phosphor-react-native/src/icons/CheckCircle';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { Text, TEXT_VARIANTS } from '@/components/atoms';
import { useTranslate } from '@/i18n';
import { useReadingSaved } from '@/stores/reading-storage';

const Check = withUnistyles(CheckCircleIcon, (theme) => ({
  color: theme.colors.semantic.accent,
  size: theme.spacing[3],
}));

export function WelcomeHeader({ date }: { date: string }) {
  const translate = useTranslate();
  const ready = useReadingSaved((s) => s.reader && s.progress);
  return (
    <View>
      <View style={styles.meta}>
        <Text style={styles.date}>{date}</Text>
        {ready && (
          <View style={styles.status}>
            <Check />
            <Text style={[styles.date, styles.saved]}>{translate('home.savedLocally')}</Text>
          </View>
        )}
      </View>
      <Text accessibilityRole="header" variant={TEXT_VARIANTS.Title1} style={styles.title}>
        Nascente
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  meta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.semantic.bgTertiary,
  },
  status: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing[1], flexShrink: 1 },
  date: {
    fontSize: theme.font.sizes.metadata,
    lineHeight: theme.font.lineHeights.metadata,
    color: theme.colors.semantic.textSecondary,
    flexShrink: 1,
  },
  saved: { color: theme.colors.semantic.accent },
  title: {
    fontFamily: theme.typography.reader.families.editorial,
    padding: theme.spacing[5],
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.semantic.bgTertiary,
  },
}));
