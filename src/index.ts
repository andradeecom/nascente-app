import 'expo-router/entry';
import './theme/config'; // <-- file that initializes Unistyles
import { configureReanimatedLogger, ReanimatedLogLevel } from 'react-native-reanimated';

// pressto and @gorhom/bottom-sheet pass dependency arrays to Reanimated hooks, which warns on native.
configureReanimatedLogger({ level: ReanimatedLogLevel.error });
