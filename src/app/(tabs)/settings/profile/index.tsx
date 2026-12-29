import { View } from 'react-native';
import { StyleSheet, UnistylesRuntime } from 'react-native-unistyles';
import { PressableScale } from 'pressto';
import { Controller } from 'react-hook-form';
import { CameraIcon } from 'phosphor-react-native/src/icons/Camera';
import { Avatar, Button, ProBadge, SafeAreaView, Switch, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { AppModal, InputField, KeyboardAwareScreen } from '@/components/molecules';
import { ChangePasswordModal, ScreenHeader } from '@/components/organisms';
import { BUTTON_SIZES, BUTTON_VARIANTS } from '@/components/atoms/Button';
import { hapticSelect } from '@/lib/haptics';
import { useThemeStore } from '@/stores/theme';
import { useTranslate } from '@/i18n';
import useProfileScreen from './use-profile-screen';

export default function ProfileScreen() {
  const t = useTranslate();
  const {
    user,
    isPro,
    fullName,
    avatarUri,
    isEditing,
    control,
    errors,
    isSaving,
    handleToggleMode,
    handlePickPhoto,
    handleSave,
    logout,
    isChangePasswordVisible,
    openChangePassword,
    closeChangePassword,
    handleChangePassword,
    isChangingPassword,
    isDeleteAccountVisible,
    openDeleteAccount,
    closeDeleteAccount,
    handleDeleteAccount,
    isDeletingAccount,
  } = useProfileScreen();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title={t('settings.profileTitle')}
        right={
          user ? (
            <View style={styles.toggle}>
              <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextSecondary}>
                {t('profile.editToggle')}
              </Text>
              <Switch value={isEditing} onValueChange={handleToggleMode} accessibilityLabel={t('profile.editToggle')} />
            </View>
          ) : undefined
        }
      />

      <KeyboardAwareScreen contentContainerStyle={styles.scroll}>
        <View style={styles.avatarBlock}>
          <View style={styles.avatarWrap}>
            <Avatar uri={avatarUri} fallback={fullName} size="xl" />
            {isEditing && <CameraBadge onPress={handlePickPhoto} accessibilityLabel={t('profile.changePhoto')} />}
          </View>
        </View>

        {isEditing ? (
          <View style={styles.form}>
            <Controller
              control={control}
              name="firstName"
              render={({ field: { onChange, onBlur, value } }) => (
                <InputField
                  label={t('profile.firstNameLabel')}
                  placeholder={t('profile.firstNamePlaceholder')}
                  autoCapitalize="words"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.firstName?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="lastName"
              render={({ field: { onChange, onBlur, value } }) => (
                <InputField
                  label={t('profile.lastNameLabel')}
                  placeholder={t('profile.lastNamePlaceholder')}
                  autoCapitalize="words"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.lastName?.message}
                />
              )}
            />
            <InputField
              label={t('profile.emailLabel')}
              value={user?.email ?? ''}
              editable={false}
              rightLabel={t('profile.emailLocked')}
            />

            <Button
              label={isSaving ? t('profile.saving') : t('profile.save')}
              variant={BUTTON_VARIANTS.Primary}
              size={BUTTON_SIZES.Large}
              fullWidth
              onPress={handleSave}
              disabled={isSaving}
              style={styles.saveButton}
            />
          </View>
        ) : (
          <View style={styles.viewBlock}>
            <View style={styles.nameRow}>
              <Text variant={TEXT_VARIANTS.Title3}>{fullName}</Text>
              {isPro && <ProBadge label={t('profile.proBadge')} />}
            </View>
            <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary}>
              {user?.email ?? ''}
            </Text>
            {user && (
              <View style={styles.viewActions}>
                <Button
                  label={t('changePassword.entryLabel')}
                  variant={BUTTON_VARIANTS.Secondary}
                  fullWidth
                  onPress={openChangePassword}
                />
                <Button label={t('common.signOut')} variant={BUTTON_VARIANTS.Secondary} fullWidth onPress={logout} />
                <Button
                  label={t('deleteAccount.entryLabel')}
                  variant={BUTTON_VARIANTS.Ghost}
                  fullWidth
                  onPress={openDeleteAccount}
                />
              </View>
            )}
          </View>
        )}
      </KeyboardAwareScreen>

      <ChangePasswordModal
        visible={isChangePasswordVisible}
        onClose={closeChangePassword}
        onSubmit={handleChangePassword}
        isLoading={isChangingPassword}
      />

      <AppModal visible={isDeleteAccountVisible} onClose={closeDeleteAccount}>
        <View style={styles.confirm}>
          <Text variant={TEXT_VARIANTS.Title3} style={styles.confirmText}>
            {t('deleteAccount.title')}
          </Text>
          <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary} style={styles.confirmText}>
            {t('deleteAccount.message')}
          </Text>
          <Button
            label={isDeletingAccount ? t('deleteAccount.deleting') : t('deleteAccount.confirm')}
            variant={BUTTON_VARIANTS.Destructive}
            fullWidth
            disabled={isDeletingAccount}
            onPress={handleDeleteAccount}
            style={styles.confirmButton}
          />
          <Button
            label={t('deleteAccount.cancel')}
            variant={BUTTON_VARIANTS.Ghost}
            fullWidth
            disabled={isDeletingAccount}
            onPress={closeDeleteAccount}
          />
        </View>
      </AppModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create((theme) => ({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.semantic.bgSecondary,
  },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: theme.spacing[5],
    paddingTop: theme.spacing[6],
    gap: theme.spacing[5],
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[2],
  },
  avatarBlock: {
    alignItems: 'center',
  },
  avatarWrap: {
    position: 'relative',
  },
  viewBlock: {
    alignItems: 'center',
    gap: theme.spacing[2],
    alignSelf: 'stretch',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[2],
  },
  form: {
    alignSelf: 'stretch',
    gap: theme.spacing[4],
  },
  saveButton: {
    marginTop: theme.spacing[2],
  },
  viewActions: {
    alignSelf: 'stretch',
    gap: theme.spacing[3],
    marginTop: theme.spacing[6],
  },
  confirm: {
    gap: theme.spacing[3],
  },
  confirmText: {
    textAlign: 'center',
  },
  confirmButton: {
    marginTop: theme.spacing[2],
  },
}));

function CameraBadge({ onPress, accessibilityLabel }: { onPress: () => void; accessibilityLabel: string }) {
  const themeName = useThemeStore((s) => s.theme);
  const theme = UnistylesRuntime.getTheme(themeName);
  const badgeStyle = {
    position: 'absolute' as const,
    right: 0,
    bottom: 0,
    width: theme.spacing[8],
    height: theme.spacing[8],
    borderRadius: theme.spacing[4],
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: theme.colors.semantic.accent,
    borderWidth: theme.spacing[0.5],
    borderColor: theme.colors.semantic.bgSecondary,
  };

  const handlePress = () => {
    hapticSelect();
    onPress();
  };

  return (
    <PressableScale
      onPress={handlePress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={badgeStyle}
    >
      <CameraIcon size={16} color={theme.colors.semantic.bgPrimary} />
    </PressableScale>
  );
}
