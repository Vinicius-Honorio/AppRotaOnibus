import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Carregando } from '../components/Carregando';
import { FaixaAviso } from '../components/FaixaAviso';
import { MensagemErro } from '../components/MensagemErro';
import { listarFavoritas, salvarFavoritas } from '../services/favoritasService';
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

/** Sem conseguir ler as favoritas, a lista de linhas ainda é útil. */
async function lerFavoritas() {
  try {
    return await listarFavoritas();
  } catch {
    return [];
  }
}

type Props = {
  aoEscolherLinha: (linha: Linha) => void;
  aoPedirAjuda: () => void;
};

export function HomeScreen({ aoEscolherLinha, aoPedirAjuda }: Props) {
  const [linhas, setLinhas] = useState<LinhaComOnibus[] | null>(null);
  const [favoritas, setFavoritas] = useState<string[]>([]);
  const [falhaAoSalvar, setFalhaAoSalvar] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [busca, setBusca] = useState('');

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        const [encontradas, salvas] = await Promise.all([listarLinhas(), lerFavoritas()]);
        const comOnibus = await Promise.all(
          encontradas.map(async (linha) => ({
            ...linha,
            quantidadeOnibus: await contarOnibus(linha.id),
          })),
        );
        if (!ativo) return;
        setFavoritas(salvas);
        setLinhas(comOnibus);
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

  async function alternarFavorita(linhaId: string) {
    const novas = favoritas.includes(linhaId)
      ? favoritas.filter((id) => id !== linhaId)
      : [...favoritas, linhaId];
    setFavoritas(novas);

    try {
      await salvarFavoritas(novas);
      setFalhaAoSalvar(false);
    } catch {
      setFalhaAoSalvar(true);
    }
  }

  const filtradas = filtrarLinhas(linhas ?? [], busca);
  // As favoritas vêm primeiro; dentro de cada grupo, a ordem original se mantém.
  const linhasEncontradas = [
    ...filtradas.filter(({ id }) => favoritas.includes(id)),
    ...filtradas.filter(({ id }) => !favoritas.includes(id)),
  ];

  return (
    <ScrollView
      style={styles.tela}
      contentContainerStyle={styles.conteudo}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.cabecalho}>
        <Text style={styles.titulo}>Rota de Ônibus</Text>
        <Pressable
          onPress={aoPedirAjuda}
          accessibilityRole="button"
          accessibilityLabel="Ajuda"
          accessibilityHint="Mostra como usar o app"
          style={({ pressed }) => [styles.ajuda, pressed && styles.pressionado]}
        >
          <Text style={styles.ajudaTexto}>?</Text>
        </Pressable>
      </View>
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

      {falhaAoSalvar && (
        <FaixaAviso texto="Não foi possível salvar suas favoritas neste aparelho." />
      )}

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

      {linhasEncontradas.map((linha) => {
        const favorita = favoritas.includes(linha.id);
        return (
          <View key={linha.id} style={styles.item}>
            <Pressable
              onPress={() => aoEscolherLinha(linha)}
              accessibilityRole="button"
              accessibilityHint="Abre o mapa da linha"
              style={({ pressed }) => [styles.linha, pressed && styles.pressionado]}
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
            </Pressable>
            <Pressable
              onPress={() => void alternarFavorita(linha.id)}
              accessibilityRole="button"
              accessibilityLabel={`Linha ${linha.numero} favorita`}
              accessibilityState={{ selected: favorita }}
              style={({ pressed }) => [styles.favorita, pressed && styles.pressionado]}
            >
              <Text style={[styles.estrela, favorita && styles.estrelaMarcada]}>
                {favorita ? '★' : '☆'}
              </Text>
            </Pressable>
          </View>
        );
      })}

      <Text style={styles.fonte}>Dados: SMTR / Prefeitura do Rio (CC BY 4.0)</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#fff' },
  conteudo: { paddingHorizontal: 24, paddingTop: 72, paddingBottom: 48 },
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ajuda: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 28,
    backgroundColor: '#ffc93c',
  },
  ajudaTexto: { fontSize: 30, fontWeight: '800', color: '#12324a' },
  titulo: { flex: 1, fontSize: 28, fontWeight: '700', color: '#12324a' },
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
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#c5d0d8',
  },
  linha: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  pressionado: { opacity: 0.6 },
  favorita: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  estrela: { fontSize: 26, color: '#4a5b68' },
  estrelaMarcada: { color: '#b26a00' },
  numero: { minWidth: 52, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  numeroTexto: { fontSize: 18, fontWeight: '700' },
  descricao: { flex: 1, marginLeft: 14 },
  nome: { fontSize: 16, fontWeight: '600', color: '#12324a' },
  detalhe: { marginTop: 2, fontSize: 14, color: '#4a5b68' },
  fonte: { marginTop: 24, fontSize: 12, color: '#4a5b68' },
});
