import { Redirect } from 'expo-router';

export default function LegacyWelcomeScreen() {
  return <Redirect href="/onboarding/preferences" />;
}
