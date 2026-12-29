import type { Ref } from 'react';
import {
  KeyboardAwareScrollView,
  type KeyboardAwareScrollViewProps,
  type KeyboardAwareScrollViewRef,
} from 'react-native-keyboard-controller';

type KeyboardAwareScreenProps = KeyboardAwareScrollViewProps & {
  children: React.ReactNode;
  ref?: Ref<KeyboardAwareScrollViewRef>;
};

export function KeyboardAwareScreen({ children, style, ...rest }: KeyboardAwareScreenProps) {
  return (
    <KeyboardAwareScrollView
      style={[flexFill, style]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      bottomOffset={24}
      showsVerticalScrollIndicator={false}
      {...rest}
    >
      {children}
    </KeyboardAwareScrollView>
  );
}

const flexFill = {
  flex: 1,
} as const;
