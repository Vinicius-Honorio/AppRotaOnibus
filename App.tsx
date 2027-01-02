import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';

import { HomeScreen } from './src/screens/HomeScreen';
import { MapaScreen } from './src/screens/MapaScreen';
import { PassoAPassoScreen } from './src/screens/PassoAPassoScreen';
import { marcarPassoAPassoComoVisto, passoAPassoJaVisto } from './src/services/passoAPassoService';
import type { Linha } from './src/types/transporte';

export default function App() {
  const [linha, setLinha] = useState<Linha | null>(null);
  /** Nulo enquanto não sabemos se é a primeira abertura, para a lista não piscar antes. */
  const [passoAPassoAberto, setPassoAPassoAberto] = useState<boolean | null>(null);
  const voltar = useCallback(() => setLinha(null), []);

  useEffect(() => {
    passoAPassoJaVisto().then(
      (visto) => setPassoAPassoAberto(!visto),
      // Sem conseguir ler, é melhor ir direto para a lista do que repetir a explicação.
      () => setPassoAPassoAberto(false),
    );
  }, []);

  const fecharPassoAPasso = useCallback(() => {
    setPassoAPassoAberto(false);
    // Se não salvar, o passo a passo só aparece de novo na próxima abertura.
    marcarPassoAPassoComoVisto().catch(() => {});
  }, []);

  const abrirPassoAPasso = useCallback(() => setPassoAPassoAberto(true), []);

  function telaAtual() {
    if (passoAPassoAberto === null) return null;
    if (passoAPassoAberto) return <PassoAPassoScreen aoFechar={fecharPassoAPasso} />;
    if (linha) return <MapaScreen linha={linha} aoVoltar={voltar} />;
    return <HomeScreen aoEscolherLinha={setLinha} aoPedirAjuda={abrirPassoAPasso} />;
  }

  return (
    <>
      {telaAtual()}
      <StatusBar style="dark" />
    </>
  );
}
