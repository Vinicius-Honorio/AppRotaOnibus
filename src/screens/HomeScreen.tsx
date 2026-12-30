import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Carregando } from '../components/Carregando';
import { MensagemErro } from '../components/MensagemErro';
import { listarLinhas } from '../services/linhasService';
import { buscarOnibusDaLinha } from '../services/onibusService';
import type { Linha } from '../types/transporte';
import { filtrarLinhas } from '../utils/filtrarLinhas';

/** A quantidade é nula quando não foi possível consultar os ônibus da linha. */
type LinhaComOnibus = Linha & { quantidadeOnibus: number | null };

async function contarOnibus(linhaId: string) {
  try {
    return (await buscarOnibusDaLinha(linhaId)).length;
  } catch {
    return null;
  }
}

type Props = {
  aoEscolherLinha: (linha: Linha) => void;
};

export function HomeScreen({ aoEscolherLinha }: Props) {
  const [linhas, setLinhas] = useState<LinhaComOnibus[] | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [busca, setBusca] = useState('');

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        const encontradas = await listarLinhas();
        const comOnibus = await Promise.all(
          encontradas.map(async (linha) => ({
            ...linha,
            quantidadeOnibus: await contarOnibus(linha.id),
          })),
        );
        if (ativo) setLinhas(comOnibus);
      } catch {
        if (ativo) setFalhou(true);
      }
    }

    void carregar();
    return () => {
      ativo = false;
    };
  }, [tentativa]);

  function tentarDeNovo() {
    setFalhou(false);
    setTentativa((atual) => atual + 1);
  }

  const linhasEncontradas = filtrarLinhas(linhas ?? [], busca);

  return (
    <ScrollView
      style={styles.tela}
      contentContainerStyle={styles.conteudo}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.titulo}>Rota de Ônibus</Text>
      <Text style={styles.aviso}>Simulação com posições gravadas do BRT do Rio</Text>

      <TextInput
        value={busca}
        onChangeText={setBusca}
        placeholder="Buscar por número ou nome"
        placeholderTextColor="#4a5b68"
        accessibilityLabel="Buscar linha por número ou nome"
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
        style={styles.busca}
      />

      {!linhas && !falhou && <Carregando texto="Carregando linhas…" />}

      {falhou && (
        <MensagemErro
          mensagem="Não foi possível carregar as linhas."
          textoBotao="Tentar de novo"
          aoTocar={tentarDeNovo}
        />
      )}

      {linhas && linhasEncontradas.length === 0 && (
        <Text style={styles.vazio} accessibilityLiveRegion="polite">
          {linhas.length === 0
            ? 'Nenhuma linha disponível no momento.'
            : `Nenhuma linha encontrada para “${busca.trim()}”.`}
        </Text>
      )}

      {linhasEncontradas.map((linha) => (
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
              {linha.tipo}
              {linha.quantidadeOnibus !== null && ` · ${linha.quantidadeOnibus} ônibus agora`}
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
  busca: {
    minHeight: 48,
    marginBottom: 12,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#e8eef2',
    fontSize: 16,
    color: '#12324a',
  },
  vazio: { paddingVertical: 24, fontSize: 15, textAlign: 'center', color: '#4a5b68' },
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
