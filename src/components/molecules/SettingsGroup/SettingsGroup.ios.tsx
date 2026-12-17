import {
  Host,
  Form,
  Section,
  Picker as SwiftUIPicker,
  Button as SwiftUIButton,
  HStack,
  Spacer,
  Image,
  Text,
} from '@expo/ui/swift-ui';
import {
  padding,
  tag,
  foregroundStyle,
  buttonStyle,
  listStyle,
  scrollContentBackground,
  listRowBackground,
} from '@expo/ui/swift-ui/modifiers';
import { UnistylesRuntime } from 'react-native-unistyles';
import { hapticSelect } from '@/lib/haptics';
import { useThemeStore } from '@/stores/theme';
import type { SettingsGroupProps, SettingsGroupItem } from './SettingsGroup.types';

export function SettingsGroup({ sections, footer }: SettingsGroupProps) {
  const themeName = useThemeStore((s) => s.theme);
  const { colors, spacing } = UnistylesRuntime.getTheme(themeName);
  const rowBackground = listRowBackground(colors.semantic.bgPrimary);

  return (
    <Host
      style={{ flex: 1, backgroundColor: 'transparent' }}
      useViewportSizeMeasurement
      colorScheme={themeName === 'dark' ? 'dark' : 'light'}
      seedColor={colors.semantic.accent}
    >
      <Form modifiers={[listStyle('insetGrouped'), scrollContentBackground('hidden')]}>
        {sections.map((section, index) => (
          <Section
            key={section.key}
            modifiers={[rowBackground]}
            footer={
              footer && index === sections.length - 1 ? (
                <SwiftUIButton modifiers={[buttonStyle('plain')]} onPress={footer.onPress}>
                  <HStack modifiers={[padding({ vertical: spacing[6] })]}>
                    <Spacer />
                    <Text modifiers={[foregroundStyle(colors.semantic.textSecondary)]}>{footer.label}</Text>
                    <Spacer />
                  </HStack>
                </SwiftUIButton>
              ) : undefined
            }
          >
            {section.items.map((item) => renderItem(item, colors.semantic.textSecondary))}
          </Section>
        ))}
      </Form>
    </Host>
  );
}

function renderItem(item: SettingsGroupItem, secondaryColor: string) {
  if (item.type === 'picker') {
    return (
      <SwiftUIPicker
        key={item.key}
        label={item.label}
        selection={item.selectedValue}
        onSelectionChange={(value) => {
          if (value != null && value !== item.selectedValue) {
            hapticSelect();
            item.onValueChange(value as string);
          }
        }}
      >
        {item.options.map((option) => (
          <Text key={option.value} modifiers={[tag(option.value)]}>
            {option.label}
          </Text>
        ))}
      </SwiftUIPicker>
    );
  }

  return (
    <SwiftUIButton key={item.key} modifiers={[buttonStyle('plain')]} onPress={item.onPress}>
      <HStack spacing={8}>
        <Text>{item.label}</Text>
        <Spacer />
        {item.value ? <Text modifiers={[foregroundStyle(secondaryColor)]}>{item.value}</Text> : null}
        <Image systemName="chevron.right" size={13} color={secondaryColor} />
      </HStack>
    </SwiftUIButton>
  );
}
