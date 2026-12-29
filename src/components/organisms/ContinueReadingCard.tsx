import { Pressable, View } from 'react-native';
import { ArrowRightIcon } from 'phosphor-react-native/src/icons/ArrowRight';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { Text, TEXT_VARIANTS, TEXT_COLORS } from '@/components/atoms';

const Arrow = withUnistyles(ArrowRightIcon, (t) => ({ size: t.spacing[4], color: t.colors.semantic.accent }));

type Props = { title: string; bookName: string; chapter: number; translationLabel: string; onPress: () => void };

export function ContinueReadingCard({ title, bookName, chapter, translationLabel, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${bookName} ${chapter}, ${translationLabel}`}
      onPress={onPress}
      style={styles.cell}
    >
      <View style={styles.heading}>
        <Text style={styles.label} variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
          {title}
        </Text>
        <Arrow />
      </View>
      <View>
        <Text variant={TEXT_VARIANTS.Title2} style={styles.reference}>
          {bookName} {chapter}
        </Text>
        <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
          {translationLabel}
        </Text>
      </View>
    </Pressable>
  );
}
const styles = StyleSheet.create((t) => ({
  cell: { flexGrow: 3, flexBasis: '50%', justifyContent: 'center', gap: t.spacing[4], padding: t.spacing[5] },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: t.spacing[1] },
  label: { flexShrink: 1 },
  reference: { fontFamily: t.typography.reader.families.editorial },
}));
