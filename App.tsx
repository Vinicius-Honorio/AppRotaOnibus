import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';

import { HomeScreen } from './src/screens/HomeScreen';
import { MapaScreen } from './src/screens/MapaScreen';
import type { Linha } from './src/types/transporte';

export default function App() {
  const [linha, setLinha] = useState<Linha | null>(null);
  const voltar = useCallback(() => setLinha(null), []);

  return (
    <>
      {linha ? (
        <MapaScreen linha={linha} aoVoltar={voltar} />
      ) : (
        <HomeScreen aoEscolherLinha={setLinha} />
      )}
      <StatusBar style="dark" />
    </>
  );
}
