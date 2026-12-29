import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { listarLinhas } from '../services/linhasService';
import { buscarOnibusDaLinha } from '../services/onibusService';
import type { Linha } from '../types/transporte';

type LinhaComOnibus = Linha & { quantidadeOnibus: number };

type Props = {
  aoEscolherLinha: (linha: Linha) => void;
};

// A busca de linhas entra em uma próxima etapa.
export function HomeScreen({ aoEscolherLinha }: Props) {
  const [linhas, setLinhas] = useState<LinhaComOnibus[]>([]);

  useEffect(() => {
    async function carregar() {
      const encontradas = await listarLinhas();
      const comOnibus = await Promise.all(
        encontradas.map(async (linha) => ({
          ...linha,
          quantidadeOnibus: (await buscarOnibusDaLinha(linha.id)).length,
        })),
      );
      setLinhas(comOnibus);
    }

    void carregar();
  }, []);

  return (
    <ScrollView style={styles.tela} contentContainerStyle={styles.conteudo}>
      <Text style={styles.titulo}>Rota de Ônibus</Text>
      <Text style={styles.aviso}>Simulação com posições gravadas do BRT do Rio</Text>

      {linhas.map((linha) => (
        <Pressable
          key={linha.id}
          onPress={() => aoEscolherLinha(linha)}
          accessibilityRole="button"
          accessibilityHint="Abre o mapa da linha"
          style={({ pressed }) => [styles.linha, pressed && styles.linhaPressionada]}
        >
          <View style={[styles.numero, { backgroundColor: linha.cor }]}>
            <Text style={[styles.numeroTexto, { color: linha.corTexto }]}>{linha.numero}</Text>
          </View>
          <View style={styles.descricao}>
            <Text style={styles.nome}>{linha.nome}</Text>
            <Text style={styles.detalhe}>
              {linha.tipo} · {linha.quantidadeOnibus} ônibus agora
            </Text>
          </View>
          <Text style={styles.abrir}>›</Text>
        </Pressable>
      ))}

      <Text style={styles.fonte}>Dados: SMTR / Prefeitura do Rio (CC BY 4.0)</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#fff' },
  conteudo: { paddingHorizontal: 24, paddingTop: 72, paddingBottom: 48 },
  titulo: { fontSize: 28, fontWeight: '700', color: '#12324a' },
  aviso: { marginTop: 4, marginBottom: 24, fontSize: 15, color: '#4a5b68' },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#c5d0d8',
  },
  linhaPressionada: { opacity: 0.6 },
  abrir: { marginLeft: 8, fontSize: 24, color: '#4a5b68' },
  numero: { minWidth: 52, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  numeroTexto: { fontSize: 18, fontWeight: '700' },
  descricao: { flex: 1, marginLeft: 14 },
  nome: { fontSize: 16, fontWeight: '600', color: '#12324a' },
  detalhe: { marginTop: 2, fontSize: 14, color: '#4a5b68' },
  fonte: { marginTop: 24, fontSize: 12, color: '#4a5b68' },
});
