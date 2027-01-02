import { useEffect, useState, type ComponentType } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  DesenhoEscolherLinha,
  DesenhoFavorita,
  DesenhoMapa,
  DesenhoPrevisao,
} from '../components/DesenhoPasso';

type Passo = {
  Desenho: ComponentType;
  /** Uma ou duas palavras: quem explica é o desenho. */
  titulo: string;
  /** Explicação completa, para o leitor de tela. */
  descricao: string;
};

const PASSOS: Passo[] = [
  {
    Desenho: DesenhoEscolherLinha,
    titulo: 'Sua linha',
    descricao: 'Toque na sua linha para abrir o mapa dela. Você pode buscar pelo número ou nome.',
  },
  {
    Desenho: DesenhoMapa,
    titulo: 'No mapa',
    descricao: 'O mapa mostra a rota, as paradas e onde os ônibus estão.',
  },
  {
    Desenho: DesenhoPrevisao,
    titulo: 'Quanto falta',
    descricao: 'Toque em uma parada para ver em quantos minutos chega o próximo ônibus.',
  },
  {
    Desenho: DesenhoFavorita,
    titulo: 'Favorita',
    descricao: 'Na lista, toque na estrela para a linha ficar sempre no topo.',
  },
];

type Props = {
  /** Chamado ao terminar ou pular. */
  aoFechar: () => void;
};

export function PassoAPassoScreen({ aoFechar }: Props) {
  const [indice, setIndice] = useState(0);
  const { Desenho, titulo, descricao } = PASSOS[indice];
  const ultimo = indice === PASSOS.length - 1;

  useEffect(() => {
    const assinatura = BackHandler.addEventListener('hardwareBackPress', () => {
      if (indice === 0) aoFechar();
      else setIndice(indice - 1);
      return true;
    });
    return () => assinatura.remove();
  }, [indice, aoFechar]);

  return (
    <View style={styles.tela}>
      <Pressable
        onPress={aoFechar}
        accessibilityRole="button"
        accessibilityHint="Fecha o passo a passo"
        style={({ pressed }) => [styles.pular, pressed && styles.pressionado]}
      >
        <Text style={styles.pularTexto}>Pular</Text>
      </Pressable>

      {/* Rola se a letra do aparelho for grande; os botões ficam sempre à vista. */}
      <ScrollView style={styles.rolagem} contentContainerStyle={styles.conteudo}>
        <View
          accessible
          accessibilityLabel={`Passo ${indice + 1} de ${PASSOS.length}. ${titulo}. ${descricao}`}
          accessibilityLiveRegion="polite"
          style={styles.passo}
        >
          <Desenho />
          <Text style={styles.titulo}>{titulo}</Text>
          <View style={styles.pontos}>
            {PASSOS.map((passo, posicao) => (
              <View
                key={passo.titulo}
                style={[styles.ponto, posicao === indice && styles.pontoAtual]}
              />
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={styles.botoes}>
        {indice > 0 && (
          <Pressable
            onPress={() => setIndice(indice - 1)}
            accessibilityRole="button"
            accessibilityLabel="Passo anterior"
            style={({ pressed }) => [styles.botao, styles.anterior, pressed && styles.pressionado]}
          >
            <Text style={[styles.botaoTexto, styles.anteriorTexto]}>‹</Text>
          </Pressable>
        )}
        <Pressable
          onPress={ultimo ? aoFechar : () => setIndice(indice + 1)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.botao, styles.proximo, pressed && styles.pressionado]}
        >
          <Text style={styles.botaoTexto}>{ultimo ? 'Começar' : 'Próximo'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, paddingTop: 48, paddingBottom: 48, backgroundColor: '#fff' },
  pressionado: { opacity: 0.6 },
  pular: {
    alignSelf: 'flex-end',
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  pularTexto: { fontSize: 18, fontWeight: '600', color: '#12324a' },
  rolagem: { flex: 1 },
  conteudo: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  passo: { alignItems: 'center' },
  titulo: {
    marginTop: 32,
    fontSize: 36,
    fontWeight: '800',
    textAlign: 'center',
    color: '#12324a',
  },
  pontos: { flexDirection: 'row', gap: 10, marginTop: 24 },
  ponto: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#7b8b97' },
  pontoAtual: { width: 32, backgroundColor: '#12324a' },
  botoes: { flexDirection: 'row', gap: 12, paddingHorizontal: 24, paddingTop: 12 },
  botao: { minHeight: 64, alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
  anterior: { width: 64, backgroundColor: '#e8eef2' },
  proximo: { flex: 1, paddingHorizontal: 16, backgroundColor: '#12324a' },
  botaoTexto: { fontSize: 22, fontWeight: '700', color: '#fff' },
  anteriorTexto: { fontSize: 36, lineHeight: 40, color: '#12324a' },
});
