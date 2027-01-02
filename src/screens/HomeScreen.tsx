import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Carregando } from '../components/Carregando';
import { FaixaAviso } from '../components/FaixaAviso';
import { Icone } from '../components/Icone';
import { MensagemErro } from '../components/MensagemErro';
import { listarFavoritas, salvarFavoritas } from '../services/favoritasService';
import { listarLinhas } from '../services/linhasService';
import { buscarOnibusDaLinha } from '../services/onibusService';
import type { Linha } from '../types/transporte';
import { filtrarLinhas } from '../utils/filtrarLinhas';
import { CANTO, CORES, TEXTO, TOQUE_MINIMO } from '../utils/tema';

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

/** O cartão mostra só o essencial; o leitor de tela recebe a frase completa. */
function descreverLinha({ numero, nome, tipo, quantidadeOnibus }: LinhaComOnibus) {
  const partes = [`Linha ${numero}`, nome, tipo];
  if (quantidadeOnibus !== null) partes.push(`${quantidadeOnibus} ônibus agora`);
  return partes.join(', ');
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
        <Icone nome="onibus" tamanho={36} />
        <Text style={styles.titulo} accessibilityRole="header">
          Rota de Ônibus
        </Text>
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
      <Text style={styles.aviso} accessibilityLabel="Simulação com posições gravadas do BRT do Rio">
        Simulação · BRT do Rio
      </Text>

      <View style={styles.busca}>
        <Icone nome="buscar" />
        <TextInput
          value={busca}
          onChangeText={setBusca}
          placeholder="Número ou nome"
          placeholderTextColor={CORES.textoSuave}
          accessibilityLabel="Buscar linha por número ou nome"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          style={styles.campo}
        />
      </View>

      {falhaAoSalvar && (
        <View style={styles.avisoFalha}>
          <FaixaAviso texto="Não foi possível salvar suas favoritas neste aparelho." />
        </View>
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
        <View
          style={styles.vazio}
          accessible
          accessibilityLiveRegion="polite"
          accessibilityLabel={
            linhas.length === 0
              ? 'Nenhuma linha disponível no momento.'
              : `Nenhuma linha encontrada para “${busca.trim()}”.`
          }
        >
          <Icone
            nome={linhas.length === 0 ? 'onibus' : 'buscar'}
            tamanho={64}
            cor={CORES.textoSuave}
          />
          <Text style={styles.vazioTexto}>Nenhuma linha</Text>
        </View>
      )}

      {linhasEncontradas.map((linha) => {
        const favorita = favoritas.includes(linha.id);
        return (
          <View key={linha.id} style={styles.cartao}>
            <Pressable
              onPress={() => aoEscolherLinha(linha)}
              accessibilityRole="button"
              accessibilityLabel={descreverLinha(linha)}
              accessibilityHint="Abre o mapa da linha"
              style={({ pressed }) => [styles.linha, pressed && styles.pressionado]}
            >
              <View style={[styles.numero, { backgroundColor: linha.cor }]}>
                <Text style={[styles.numeroTexto, { color: linha.corTexto }]}>{linha.numero}</Text>
              </View>
              <View style={styles.descricao}>
                <Text style={styles.nome}>{linha.nome}</Text>
                <View style={styles.detalhes}>
                  {linha.quantidadeOnibus !== null && (
                    <View style={styles.quantidade}>
                      <Icone nome="onibus" />
                      <Text style={styles.quantidadeTexto}>{linha.quantidadeOnibus}</Text>
                    </View>
                  )}
                  <Text style={styles.tipo}>{linha.tipo}</Text>
                </View>
              </View>
            </Pressable>
            <Pressable
              onPress={() => void alternarFavorita(linha.id)}
              accessibilityRole="button"
              accessibilityLabel={`Linha ${linha.numero} favorita`}
              accessibilityState={{ selected: favorita }}
              style={({ pressed }) => [styles.favorita, pressed && styles.pressionado]}
            >
              <Icone
                nome={favorita ? 'estrela-marcada' : 'estrela'}
                tamanho={36}
                cor={favorita ? CORES.favorita : CORES.textoSuave}
              />
            </Pressable>
          </View>
        );
      })}

      <Text style={styles.fonte}>Dados: SMTR / Prefeitura do Rio (CC BY 4.0)</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: CORES.fundo },
  conteudo: { paddingHorizontal: 16, paddingTop: 72, paddingBottom: 48 },
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ajuda: {
    width: TOQUE_MINIMO,
    height: TOQUE_MINIMO,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: TOQUE_MINIMO / 2,
    backgroundColor: CORES.destaque,
  },
  ajudaTexto: { fontSize: 30, fontWeight: '800', color: CORES.texto },
  titulo: { flex: 1, fontSize: 28, fontWeight: '700', color: CORES.texto },
  aviso: { marginTop: 4, marginBottom: 20, fontSize: TEXTO.pequeno, color: CORES.textoSuave },
  busca: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
    paddingHorizontal: 16,
    borderRadius: CANTO,
    backgroundColor: CORES.fundoSuave,
  },
  avisoFalha: { marginBottom: 16 },
  campo: { flex: 1, minHeight: TOQUE_MINIMO, fontSize: TEXTO.normal, color: CORES.texto },
  vazio: { alignItems: 'center', gap: 12, paddingVertical: 48 },
  vazioTexto: { fontSize: TEXTO.titulo, fontWeight: '700', color: CORES.texto },
  cartao: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: CORES.textoSuave,
    borderRadius: CANTO,
    backgroundColor: CORES.fundo,
  },
  linha: { flex: 1, flexDirection: 'row', alignItems: 'center', padding: 12 },
  pressionado: { opacity: 0.6 },
  favorita: { width: 64, minHeight: TOQUE_MINIMO, alignItems: 'center', justifyContent: 'center' },
  numero: {
    minWidth: 72,
    minHeight: 72,
    paddingHorizontal: 8,
    borderRadius: CANTO,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numeroTexto: { fontSize: 32, fontWeight: '700' },
  descricao: { flex: 1, marginLeft: 12 },
  nome: { fontSize: TEXTO.normal, fontWeight: '600', color: CORES.texto },
  detalhes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 14,
    marginTop: 6,
  },
  quantidade: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  quantidadeTexto: { fontSize: TEXTO.titulo, fontWeight: '700', color: CORES.texto },
  tipo: { fontSize: 16, color: CORES.textoSuave },
  fonte: { marginTop: 16, fontSize: TEXTO.pequeno, color: CORES.textoSuave },
});
