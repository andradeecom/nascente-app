import { Redirect } from 'expo-router';

export default function LegacyAccountScreen() {
  return <Redirect href="/onboarding/account/login" />;
}
