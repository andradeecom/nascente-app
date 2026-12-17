export type SettingsPickerItem = {
  type: 'picker';
  key: string;
  label: string;
  options: { value: string; label: string }[];
  selectedValue: string;
  onValueChange: (value: string) => void;
};

export type SettingsNavItem = {
  type: 'nav';
  key: string;
  label: string;
  value?: string;
  onPress: () => void;
};

export type SettingsGroupItem = SettingsPickerItem | SettingsNavItem;

export type SettingsGroupSection = {
  key: string;
  items: SettingsGroupItem[];
};

export type SettingsGroupProps = {
  sections: SettingsGroupSection[];
  footer?: { label: string; onPress: () => void };
};
