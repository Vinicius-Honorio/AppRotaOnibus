import { useEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Polyline } from 'react-native-maps';

import { Carregando } from '../components/Carregando';
import { FaixaAviso } from '../components/FaixaAviso';
import { MarcadorDesenhado } from '../components/MarcadorDesenhado';
import { MarcadorOnibus } from '../components/MarcadorOnibus';
import { MensagemErro } from '../components/MensagemErro';
import { buscarLinha } from '../services/linhasService';
import { buscarOnibusDaLinha } from '../services/onibusService';
import type { Coordenada, Linha, LinhaDetalhada, Onibus, Sentido } from '../types/transporte';
import { formatarHorario } from '../utils/formatarHorario';
import { useSemConexao } from '../utils/useSemConexao';

const INTERVALO_ATUALIZACAO_MS = 10_000;
/** Um pouco menor que o intervalo, para uma animação terminar antes da próxima. */
const DURACAO_MOVIMENTO_MS = 9_500;

type Props = {
  linha: Linha;
  aoVoltar: () => void;
};

/** Região do mapa que mostra todos os pontos, com uma folga nas bordas. */
function regiaoDosPontos(pontos: Coordenada[]) {
  const latitudes = pontos.map(({ latitude }) => latitude);
  const longitudes = pontos.map(({ longitude }) => longitude);
  const norte = Math.max(...latitudes);
  const sul = Math.min(...latitudes);
  const leste = Math.max(...longitudes);
  const oeste = Math.min(...longitudes);

  return {
    latitude: (norte + sul) / 2,
    longitude: (leste + oeste) / 2,
    latitudeDelta: (norte - sul) * 1.2,
    longitudeDelta: (leste - oeste) * 1.2,
  };
}

export function MapaScreen({ linha, aoVoltar }: Props) {
  const [detalhes, setDetalhes] = useState<LinhaDetalhada | null>(null);
  const [erroLinha, setErroLinha] = useState<'falha' | 'nao-encontrada' | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [onibus, setOnibus] = useState<Onibus[] | null>(null);
  const [falhaOnibus, setFalhaOnibus] = useState(false);
  const [sentido, setSentido] = useState<Sentido>('ida');
  const [mapaPronto, setMapaPronto] = useState(false);
  const semConexao = useSemConexao();

  useEffect(() => {
    const assinatura = BackHandler.addEventListener('hardwareBackPress', () => {
      aoVoltar();
      return true;
    });
    return () => assinatura.remove();
  }, [aoVoltar]);

  useEffect(() => {
    let ativo = true;

    async function carregarLinha() {
      try {
        const encontrada = await buscarLinha(linha.id);
        if (!ativo) return;
        setDetalhes(encontrada);
        setErroLinha(encontrada ? null : 'nao-encontrada');
      } catch {
        if (ativo) setErroLinha('falha');
      }
    }

    void carregarLinha();
    return () => {
      ativo = false;
    };
  }, [linha.id, tentativa]);

  useEffect(() => {
    let ativo = true;

    async function atualizarOnibus() {
      try {
        const encontrados = await buscarOnibusDaLinha(linha.id);
        if (!ativo) return;
        setOnibus(encontrados);
        setFalhaOnibus(false);
      } catch {
        // Mantém os ônibus já mostrados; a próxima atualização tenta de novo.
        if (ativo) setFalhaOnibus(true);
      }
    }

    void atualizarOnibus();
    const intervalo = setInterval(() => void atualizarOnibus(), INTERVALO_ATUALIZACAO_MS);

    return () => {
      ativo = false;
      clearInterval(intervalo);
    };
  }, [linha.id]);

  function tentarDeNovo() {
    setErroLinha(null);
    setTentativa((atual) => atual + 1);
  }

  const regiaoInicial = useMemo(
    () => (detalhes ? regiaoDosPontos(detalhes.trajetos.flatMap(({ pontos }) => pontos)) : null),
    [detalhes],
  );
  const trajeto = detalhes?.trajetos.find((item) => item.sentido === sentido);
  const onibusNoSentido = (onibus ?? []).filter((item) => item.sentido === sentido);
  const ultimaPosicao = Math.max(...onibusNoSentido.map(({ atualizadoEm }) => atualizadoEm));

  let resumoOnibus = `${onibusNoSentido.length} ônibus neste sentido`;
  if (!onibus) resumoOnibus = falhaOnibus ? 'Ônibus indisponíveis' : 'Procurando ônibus…';

  let aviso: string | null = null;
  if (semConexao) aviso = 'Sem conexão com a internet. O mapa pode aparecer incompleto.';
  else if (falhaOnibus) aviso = 'Não foi possível atualizar os ônibus. Tentando de novo…';
  else if (onibus && onibusNoSentido.length === 0) aviso = 'Nenhum ônibus neste sentido agora.';

  return (
    <View style={styles.tela}>
      <View style={styles.cabecalho}>
        <Pressable
          onPress={aoVoltar}
          accessibilityRole="button"
          accessibilityLabel="Voltar para a lista de linhas"
          hitSlop={8}
          style={styles.voltar}
        >
          <Text style={styles.voltarTexto}>‹</Text>
        </Pressable>
        <View style={[styles.numero, { backgroundColor: linha.cor }]}>
          <Text style={[styles.numeroTexto, { color: linha.corTexto }]}>{linha.numero}</Text>
        </View>
        <View style={styles.descricao}>
          <Text style={styles.nome}>{linha.nome}</Text>
          <Text style={styles.detalhe}>{resumoOnibus}</Text>
          {onibusNoSentido.length > 0 && (
            <Text style={styles.detalhe}>Última posição: {formatarHorario(ultimaPosicao)}</Text>
          )}
        </View>
      </View>

      <View style={styles.sentidos}>
        {detalhes?.trajetos.map((item) => {
          const selecionado = item.sentido === sentido;
          return (
            <Pressable
              key={item.sentido}
              onPress={() => setSentido(item.sentido)}
              accessibilityRole="button"
              accessibilityState={{ selected: selecionado }}
              style={[styles.sentido, selecionado && styles.sentidoSelecionado]}
            >
              <Text style={[styles.sentidoTexto, selecionado && styles.sentidoTextoSelecionado]}>
                Para {item.destino}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {aviso && !erroLinha && <FaixaAviso texto={aviso} />}

      <View style={styles.mapa}>
        {!detalhes && !erroLinha && <Carregando texto="Carregando a linha…" />}

        {erroLinha === 'falha' && (
          <MensagemErro
            mensagem="Não foi possível carregar esta linha."
            textoBotao="Tentar de novo"
            aoTocar={tentarDeNovo}
          />
        )}

        {erroLinha === 'nao-encontrada' && (
          <MensagemErro
            mensagem="Esta linha não foi encontrada."
            textoBotao="Voltar para a lista"
            aoTocar={aoVoltar}
          />
        )}

        {regiaoInicial && trajeto && (
          <MapView
            style={styles.mapa}
            initialRegion={regiaoInicial}
            toolbarEnabled={false}
            onMapReady={() => setMapaPronto(true)}
          >
            <Polyline
              key={sentido}
              coordinates={trajeto.pontos}
              strokeColor={linha.cor}
              strokeWidth={5}
            />

            {trajeto.paradas.map((parada, indice) => (
              <MarcadorDesenhado
                key={`${sentido}-${indice}-${parada.id}`}
                coordinate={parada}
                title={parada.nome}
                anchor={{ x: 0.5, y: 0.5 }}
                zIndex={1}
              >
                <View style={[styles.parada, { borderColor: linha.cor }]} />
              </MarcadorDesenhado>
            ))}

            {/* Animar um marcador antes de o mapa ficar pronto pode fechar o app no Android. */}
            {mapaPronto &&
              onibusNoSentido.map((item) => (
                <MarcadorOnibus key={item.id} onibus={item} duracaoMs={DURACAO_MOVIMENTO_MS} />
              ))}
          </MapView>
        )}
      </View>

      <Text style={styles.fonte}>
        Simulação com posições gravadas · Dados: SMTR / Prefeitura do Rio (CC BY 4.0)
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#fff' },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 56,
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  voltar: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  voltarTexto: { fontSize: 36, lineHeight: 38, color: '#12324a' },
  numero: { minWidth: 52, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  numeroTexto: { fontSize: 18, fontWeight: '700' },
  descricao: { flex: 1, marginLeft: 14 },
  nome: { fontSize: 16, fontWeight: '600', color: '#12324a' },
  detalhe: { marginTop: 2, fontSize: 14, color: '#4a5b68' },
  sentidos: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  sentido: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#e8eef2',
  },
  sentidoSelecionado: { backgroundColor: '#12324a' },
  sentidoTexto: { fontSize: 14, fontWeight: '600', textAlign: 'center', color: '#12324a' },
  sentidoTextoSelecionado: { color: '#fff' },
  mapa: { flex: 1 },
  parada: { width: 12, height: 12, borderRadius: 6, borderWidth: 3, backgroundColor: '#fff' },
  fonte: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 48,
    fontSize: 12,
    color: '#4a5b68',
  },
});
