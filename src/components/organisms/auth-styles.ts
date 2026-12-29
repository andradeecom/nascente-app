import { StyleSheet } from 'react-native-unistyles';

export const authStyles = StyleSheet.create((theme) => ({
  header: {
    paddingHorizontal: theme.spacing[5],
    paddingTop: theme.spacing[4],
    paddingBottom: theme.spacing[4],
    gap: theme.spacing[2],
    borderBottomWidth: 1,
    borderColor: theme.colors.semantic.bgTertiary,
  },
  title: { fontFamily: theme.typography.reader.families.editorial, fontWeight: theme.font.weights.medium },
  form: { padding: theme.spacing[5], gap: theme.spacing[4] },
  footer: { paddingHorizontal: theme.spacing[5], gap: theme.spacing[4] },
  passwordToggle: {
    minWidth: theme.spacing[12],
    minHeight: theme.spacing[12],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -theme.spacing[5],
  },
  socialButtons: { gap: theme.spacing[3] },
  nameRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[3] },
  nameField: { flexGrow: 1, flexBasis: theme.spacing[32] },
  legal: { textAlign: 'center', lineHeight: theme.spacing[6] },
  legalLink: { textDecorationLine: 'underline' },
}));
