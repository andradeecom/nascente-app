import { apiOrigin } from '@/lib/api-config';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { StyleSheet, UnistylesRuntime } from 'react-native-unistyles';
import { TrashIcon } from 'phosphor-react-native/src/icons/Trash';
import { PostHogMaskView } from 'posthog-react-native';
import { Button, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { AppModal } from '@/components/molecules';
import { useTranslate } from '@/i18n';
import { useThemeStore } from '@/stores/theme';
import { BUTTON_VARIANTS } from '../atoms/Button';

type NoteEditorModalProps = {
  visible: boolean;
  reference: string;
  initialBody: string;
  onSave: (body: string) => void;
  onDelete: () => void;
  hasExistingNote: boolean;
  onClose: () => void;
  onShow?: () => void;
  onDismiss?: () => void;
};

export function NoteEditorModal({
  visible,
  reference,
  initialBody,
  onSave,
  onDelete,
  hasExistingNote,
  onClose,
  onShow,
  onDismiss,
}: NoteEditorModalProps) {
  const translate = useTranslate();
  const [body, setBody] = useState(initialBody);
  const [wasVisible, setWasVisible] = useState(visible);
  if (wasVisible !== visible) {
    setWasVisible(visible);
    if (visible) setBody(initialBody);
  }

  const trimmed = body.trim();

  const themeName = useThemeStore((s) => s.theme);
  const theme = UnistylesRuntime.getTheme(themeName);

  return (
    <AppModal visible={visible} onClose={onClose} onShow={onShow} onDismiss={onDismiss}>
      <View style={styles.content}>
        <Text variant={TEXT_VARIANTS.Overline} color={TEXT_COLORS.TextTertiary} style={styles.label}>
          {translate('study.note.title')}
        </Text>
        <Text variant={TEXT_VARIANTS.Title3} style={styles.reference}>
          {reference}
        </Text>

        <PostHogMaskView>
          <TextInput
            maxLength={apiOrigin() ? 50000 : undefined}
            value={body}
            onChangeText={setBody}
            placeholder={translate('study.note.placeholder')}
            placeholderTextColor={theme.colors.semantic.textSecondary}
            style={styles.input}
            multiline
            textAlignVertical="top"
            autoFocus
          />
        </PostHogMaskView>

        <Button
          label={translate('study.note.save')}
          onPress={() => onSave(trimmed)}
          disabled={trimmed.length === 0}
          fullWidth
        />

        {hasExistingNote ? (
          <Button
            variant={BUTTON_VARIANTS.Ghost}
            label={translate('study.note.delete')}
            icon={<TrashIcon size={18} color={theme.colors.semantic.danger} />}
            onPress={onDelete}
            fullWidth
            style={styles.delete}
          />
        ) : null}
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create((theme) => ({
  content: {
    gap: theme.spacing[2],
  },
  label: {
    textAlign: 'center',
  },
  reference: {
    textAlign: 'center',
    marginBottom: theme.spacing[3],
  },
  input: {
    minHeight: 120,
    borderWidth: 1,
    borderColor: theme.colors.semantic.bgTertiary,
    borderRadius: theme.radius.none,
    backgroundColor: theme.colors.semantic.bgSecondary,
    padding: theme.spacing[3],
    fontSize: theme.font.sizes.callout,
    fontFamily: theme.font.family,
    color: theme.colors.semantic.textPrimary,
    marginBottom: theme.spacing[2],
  },
  delete: {
    marginTop: theme.spacing[1],
  },
}));
