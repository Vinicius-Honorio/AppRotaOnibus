import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Parada } from '../types/transporte';
import { formatarDistancia } from '../utils/formatarDistancia';
import type { SituacaoLocalizacao } from '../utils/useMinhaLocalizacao';

const TEXTOS: Record<
  Exclude<SituacaoLocalizacao, 'ligada'>,
  { texto: string; botao: string | null }
> = {
  desligada: { texto: 'Veja qual parada está mais perto de você.', botao: 'Usar localização' },
  procurando: { texto: 'Procurando sua localização…', botao: null },
  negada: { texto: 'Sem permissão para usar sua localização.', botao: 'Permitir' },
  bloqueada: {
    texto: 'Permita a localização nas configurações do aparelho.',
    botao: 'Configurações',
  },
  indisponivel: {
    texto: 'Localização indisponível. Confira se ela está ligada no aparelho.',
    botao: 'Tentar de novo',
  },
};

type Props = {
  situacao: SituacaoLocalizacao;
  maisProxima: { parada: Parada; distancia: number } | null;
  aoAtivar: () => void;
  aoVerNoMapa: () => void;
};

/** Mostra a parada mais próxima ou o que falta para descobri-la. */
export function PainelLocalizacao({ situacao, maisProxima, aoAtivar, aoVerNoMapa }: Props) {
  const { texto, botao } =
    situacao === 'ligada' ? { texto: '', botao: 'Ver no mapa' } : TEXTOS[situacao];

  return (
    <View style={styles.painel}>
      <View style={styles.descricao}>
        {maisProxima ? (
          <>
            <Text style={styles.detalhe}>Parada mais próxima</Text>
            <Text style={styles.nome}>{maisProxima.parada.nome}</Text>
            <Text style={styles.detalhe}>
              {formatarDistancia(maisProxima.distancia)} em linha reta
            </Text>
          </>
        ) : (
          <Text style={styles.detalhe} accessibilityLiveRegion="polite">
            {texto}
          </Text>
        )}
      </View>
      {botao && (
        <Pressable
          onPress={situacao === 'ligada' ? aoVerNoMapa : aoAtivar}
          accessibilityRole="button"
          style={({ pressed }) => [styles.botao, pressed && styles.botaoPressionado]}
        >
          <Text style={styles.botaoTexto}>{botao}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  painel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 72,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  descricao: { flex: 1 },
  nome: { fontSize: 16, fontWeight: '600', color: '#12324a' },
  detalhe: { fontSize: 14, color: '#4a5b68' },
  botao: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#e8eef2',
  },
  botaoPressionado: { opacity: 0.6 },
  botaoTexto: { fontSize: 14, fontWeight: '600', color: '#12324a' },
});
