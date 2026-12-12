import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HomePage } from './pages/HomePage';
import { InputProvider } from './context/InputContext';
import { DataProvider } from './context/DataContext';

import { GlassProvider } from './components/GlassSurface';

export default function App() {
  return (
    <SafeAreaProvider>
      <GlassProvider>
        <DataProvider>
          <InputProvider><HomePage /></InputProvider>
        </DataProvider>
      </GlassProvider>
    </SafeAreaProvider>
  );
}
