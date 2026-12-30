import {
  Accuracy,
  getForegroundPermissionsAsync,
  requestForegroundPermissionsAsync,
  watchPositionAsync,
  type LocationSubscription,
} from 'expo-location';
import { useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';

import type { Coordenada } from '../types/transporte';

const DISTANCIA_MINIMA_METROS = 10;

export type SituacaoLocalizacao =
  | 'desligada'
  | 'procurando'
  | 'ligada'
  /** A pessoa recusou, mas o aparelho ainda deixa perguntar de novo. */
  | 'negada'
  /** Só dá para permitir pelas configurações do aparelho. */
  | 'bloqueada'
  /** Há permissão, mas o aparelho não informa a posição (GPS desligado, por exemplo). */
  | 'indisponivel';

/**
 * Acompanha a posição da pessoa enquanto a tela estiver aberta.
 *
 * A permissão só é pedida em `ativar`; se já foi dada antes, começa sozinho.
 * A posição fica só na memória do aparelho.
 */
export function useMinhaLocalizacao() {
  const [permitida, setPermitida] = useState(false);
  const [recusa, setRecusa] = useState<'negada' | 'bloqueada' | null>(null);
  const [posicao, setPosicao] = useState<Coordenada | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  // Confere ao abrir e ao voltar para o app, pois a permissão pode ter mudado nas configurações.
  useEffect(() => {
    let ativo = true;

    async function conferirPermissao() {
      try {
        const { granted } = await getForegroundPermissionsAsync();
        if (!ativo) return;
        setPermitida(granted);
        if (granted) setRecusa(null);
        else setPosicao(null);
      } catch {
        // Sem resposta do aparelho, o botão de ativar continua disponível.
      }
    }

    void conferirPermissao();
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') void conferirPermissao();
    });

    return () => {
      ativo = false;
      assinatura.remove();
    };
  }, []);

  useEffect(() => {
    if (!permitida) return;

    let ativo = true;
    let assinatura: LocationSubscription | null = null;

    async function acompanhar() {
      try {
        const nova = await watchPositionAsync(
          { accuracy: Accuracy.Balanced, distanceInterval: DISTANCIA_MINIMA_METROS },
          ({ coords }) => {
            if (!ativo) return;
            setPosicao({ latitude: coords.latitude, longitude: coords.longitude });
            setFalhou(false);
          },
          () => {
            if (ativo) setFalhou(true);
          },
        );
        // A tela pode ter fechado enquanto o aparelho respondia.
        if (ativo) assinatura = nova;
        else nova.remove();
      } catch {
        if (ativo) setFalhou(true);
      }
    }

    void acompanhar();
    return () => {
      ativo = false;
      assinatura?.remove();
    };
  }, [permitida, tentativa]);

  async function ativar() {
    try {
      if (recusa === 'bloqueada') {
        await Linking.openSettings();
        return;
      }

      const { granted, canAskAgain } = await requestForegroundPermissionsAsync();
      setPermitida(granted);
      setRecusa(granted ? null : canAskAgain ? 'negada' : 'bloqueada');
      setFalhou(false);
      setTentativa((atual) => atual + 1);
    } catch {
      setFalhou(true);
    }
  }

  let situacao: SituacaoLocalizacao = 'desligada';
  if (recusa) situacao = recusa;
  else if (falhou) situacao = 'indisponivel';
  else if (posicao) situacao = 'ligada';
  else if (permitida) situacao = 'procurando';

  return { situacao, posicao: situacao === 'ligada' ? posicao : null, ativar };
}
