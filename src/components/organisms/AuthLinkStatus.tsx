import { View } from 'react-native';
import { Button, Text, TEXT_COLORS, TEXT_VARIANTS } from '@/components/atoms';
import { BUTTON_SIZES } from '@/components/atoms/Button';
import { AuthScreen } from '@/components/organisms/AuthScreen';
import { authStyles as styles } from '@/components/organisms/auth-styles';

type Props = { title: string; description: string; actionLabel: string; onAction: () => void };
export function AuthLinkStatus({ title, description, actionLabel, onAction }: Props) {
  return (
    <AuthScreen>
      <View style={styles.header}>
        <Text accessibilityRole="header" variant={TEXT_VARIANTS.Display} style={styles.title}>
          {title}
        </Text>
        <Text color={TEXT_COLORS.TextSecondary}>{description}</Text>
      </View>
      <View style={styles.form}>
        <Button fullWidth size={BUTTON_SIZES.Large} label={actionLabel} onPress={onAction} />
      </View>
    </AuthScreen>
  );
}
