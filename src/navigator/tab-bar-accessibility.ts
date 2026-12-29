import { createContext } from 'react';

export const SetTabBarAccessibilityHidden = createContext<(hidden: boolean) => void>(() => {});
