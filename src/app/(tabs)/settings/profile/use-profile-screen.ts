import { apiOrigin } from '@/lib/api-config';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import * as ImagePicker from 'expo-image-picker';
import Toast from 'react-native-toast-message';
import { router } from 'expo-router';
import { useAuthStore } from '@/stores/auth';
import { useIsPro, useDeleteAccount, useLogout, useResetPassword, useUpdateProfile } from '@/hooks';
import { uploadAvatar } from '@/lib/avatar-storage';
import { createProfileSchema, type ProfileFormData } from '@/schemas/profile';
import { translate } from '@/i18n';

export default function useProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const isPro = useIsPro();
  const logoutMutation = useLogout();
  const updateProfile = useUpdateProfile();

  const logout = async () => {
    await logoutMutation();
    router.replace('/(tabs)/settings');
  };

  const [isEditing, setIsEditing] = useState(false);
  const [pendingPhotoUri, setPendingPhotoUri] = useState<string | null>(null);

  const [isChangePasswordVisible, setIsChangePasswordVisible] = useState(false);
  const changePasswordMutation = useResetPassword();

  const openChangePassword = () => (apiOrigin() ? router.push('/forgot-password') : setIsChangePasswordVisible(true));
  const closeChangePassword = () => setIsChangePasswordVisible(false);

  const handleChangePassword = (password: string) => {
    changePasswordMutation.mutate(password, {
      onSuccess: () => {
        setIsChangePasswordVisible(false);
        Toast.show({ type: 'success', text1: translate('changePassword.successTitle') });
      },
      onError: (error) => {
        Toast.show({
          type: 'error',
          text1: translate('changePassword.failedTitle'),
          text2: error instanceof Error ? error.message : translate('errors.generic'),
        });
      },
    });
  };

  const [isDeleteAccountVisible, setIsDeleteAccountVisible] = useState(false);
  const deleteAccountMutation = useDeleteAccount();

  const openDeleteAccount = () => setIsDeleteAccountVisible(true);
  const closeDeleteAccount = () => {
    if (deleteAccountMutation.isPending) return;
    setIsDeleteAccountVisible(false);
  };

  const handleDeleteAccount = () => {
    deleteAccountMutation.mutate(undefined, {
      onSuccess: () => {
        setIsDeleteAccountVisible(false);
        router.replace('/(tabs)');
        Toast.show({ type: 'success', text1: translate('deleteAccount.successTitle') });
      },
      onError: (error) => {
        setIsDeleteAccountVisible(false);
        Toast.show({
          type: 'error',
          text1: translate('deleteAccount.failedTitle'),
          text2:
            error.message === 'RECENT_LOGIN_REQUIRED'
              ? translate('deleteAccount.recentLogin')
              : error instanceof Error
                ? error.message
                : translate('errors.generic'),
        });
      },
    });
  };

  const schema = useMemo(() => createProfileSchema(), []);
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormData>({
    resolver: standardSchemaResolver(schema),
    defaultValues: { firstName: user?.firstName ?? '', lastName: user?.lastName ?? '' },
  });

  useEffect(() => {
    if (!isEditing) {
      reset({ firstName: user?.firstName ?? '', lastName: user?.lastName ?? '' });
    }
  }, [user?.firstName, user?.lastName, isEditing, reset]);

  const enterEditMode = () => setIsEditing(true);

  const cancelEdit = () => {
    setPendingPhotoUri(null);
    reset({ firstName: user?.firstName ?? '', lastName: user?.lastName ?? '' });
    setIsEditing(false);
  };

  const handleToggleMode = (nextEditing: boolean) => {
    if (nextEditing) enterEditMode();
    else cancelEdit();
  };

  const handlePickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Toast.show({ type: 'error', text1: translate('profile.photoPermissionDenied') });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
    });
    if (result.canceled) return;

    setPendingPhotoUri(result.assets[0].uri);
  };

  const onSubmit = async (data: ProfileFormData) => {
    if (!user) return;
    try {
      let profileImageUrl = user.profileImageUrl ?? null;
      if (pendingPhotoUri) {
        profileImageUrl = await uploadAvatar(pendingPhotoUri, user.profileImageUrl);
      }

      await updateProfile.mutateAsync({
        firstName: data.firstName,
        lastName: data.lastName,
        profileImageUrl,
      });

      setPendingPhotoUri(null);
      setIsEditing(false);
      Toast.show({ type: 'success', text1: translate('profile.savedTitle') });
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: translate('profile.saveFailed'),
        text2: error instanceof Error ? error.message : translate('errors.generic'),
      });
    }
  };

  const handleSave = () => handleSubmit(onSubmit)();

  const fullName = user ? `${user.firstName} ${user.lastName}`.trim() : 'Guest';
  const avatarUri = pendingPhotoUri ?? user?.profileImageUrl ?? undefined;

  return {
    user,
    isPro,
    fullName,
    avatarUri,
    isEditing,
    control,
    errors,
    isSaving: updateProfile.isPending,
    handleToggleMode,
    handlePickPhoto,
    handleSave,
    logout,
    isChangePasswordVisible,
    openChangePassword,
    closeChangePassword,
    handleChangePassword,
    isChangingPassword: changePasswordMutation.isPending,
    isDeleteAccountVisible,
    openDeleteAccount,
    closeDeleteAccount,
    handleDeleteAccount,
    isDeletingAccount: deleteAccountMutation.isPending,
  };
}
