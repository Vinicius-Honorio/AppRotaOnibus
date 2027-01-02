import {
  Camera,
  GeoJSONSource,
  Layer,
  Map as Mapa,
  type CameraRef,
  type PressEventWithFeatures,
} from '@maplibre/maplibre-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
  Pressable,
  StyleSheet,
  Text,
  View,
  type NativeSyntheticEvent,
} from 'react-native';

import { Carregando } from '../components/Carregando';
import { FaixaAviso } from '../components/FaixaAviso';
import { MarcadorOnibus } from '../components/MarcadorOnibus';
import { MensagemErro } from '../components/MensagemErro';
import { Painel } from '../components/Painel';
import { PainelLocalizacao } from '../components/PainelLocalizacao';
import { buscarLinha } from '../services/linhasService';
import { buscarOnibusDaLinha } from '../services/onibusService';
import type { Linha, LinhaDetalhada, Onibus, Parada, Sentido } from '../types/transporte';
import { desenhoDaRota } from '../utils/desenhoDaRota';
import { ESTILO_DO_MAPA, ESTILO_SEM_FUNDO } from '../utils/estiloDoMapa';
import { formatarHorario } from '../utils/formatarHorario';
import { limitesDosPontos } from '../utils/geografia';
import { paradaMaisProxima } from '../utils/paradaMaisProxima';
import { preverChegada } from '../utils/preverChegada';
import { useMinhaLocalizacao } from '../utils/useMinhaLocalizacao';
import { useSemConexao } from '../utils/useSemConexao';

const INTERVALO_ATUALIZACAO_MS = 10_000;
/** Um pouco menor que o intervalo, para uma animação terminar antes da próxima. */
const DURACAO_MOVIMENTO_MS = 9_500;
/** Folga entre o que interessa e a borda do mapa. */
const FOLGA_ROTA = { top: 32, right: 32, bottom: 32, left: 32 };
/** Maior que a da rota, para a pessoa e a parada não ficarem coladas na borda. */
const FOLGA_PARADA_PROXIMA = { top: 64, right: 64, bottom: 64, left: 64 };

type Props = {
  linha: Linha;
  aoVoltar: () => void;
};

export function MapaScreen({ linha, aoVoltar }: Props) {
  const [detalhes, setDetalhes] = useState<LinhaDetalhada | null>(null);
  const [erroLinha, setErroLinha] = useState<'falha' | 'nao-encontrada' | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [onibus, setOnibus] = useState<Onibus[] | null>(null);
  const [falhaOnibus, setFalhaOnibus] = useState(false);
  const [consultadoEm, setConsultadoEm] = useState(0);
  const [sentido, setSentido] = useState<Sentido>('ida');
  const [paradaEscolhida, setParadaEscolhida] = useState<Parada | null>(null);
  const [onibusEscolhidoId, setOnibusEscolhidoId] = useState<string | null>(null);
  const [falhaFundo, setFalhaFundo] = useState(false);
  const camera = useRef<CameraRef>(null);
  const semConexao = useSemConexao();
  const [estavaSemConexao, setEstavaSemConexao] = useState(semConexao);
  const { situacao, posicao, ativar } = useMinhaLocalizacao();

  if (estavaSemConexao !== semConexao) {
    setEstavaSemConexao(semConexao);
    // A internet voltou: tenta de novo o mapa de fundo.
    if (!semConexao) setFalhaFundo(false);
  }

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
        setConsultadoEm(Date.now());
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

  const limitesDaLinha = useMemo(
    () => (detalhes ? limitesDosPontos(detalhes.trajetos.flatMap(({ pontos }) => pontos)) : null),
    [detalhes],
  );
  const trajeto = detalhes?.trajetos.find((item) => item.sentido === sentido);
  const onibusNoSentido = (onibus ?? []).filter((item) => item.sentido === sentido);
  const maisProxima = trajeto && posicao ? paradaMaisProxima(trajeto.paradas, posicao) : null;
  const onibusEscolhido = onibusNoSentido.find(({ id }) => id === onibusEscolhidoId);
  const ultimaPosicao = Math.max(...onibusNoSentido.map(({ atualizadoEm }) => atualizadoEm));

  function escolherSentido(novo: Sentido) {
    setSentido(novo);
    fecharEscolha();
  }

  function fecharEscolha() {
    setParadaEscolhida(null);
    setOnibusEscolhidoId(null);
  }

  function escolherOnibus(id: string) {
    setParadaEscolhida(null);
    setOnibusEscolhidoId(id);
  }

  /** Com o mapa afastado, um toque pode pegar várias paradas: vale a mais perto do dedo. */
  function escolherParada({ nativeEvent }: NativeSyntheticEvent<PressEventWithFeatures>) {
    const ids = nativeEvent.features.map(({ properties }) => properties?.id);
    const tocadas = trajeto?.paradas.filter(({ id }) => ids.includes(id)) ?? [];
    const [longitude, latitude] = nativeEvent.lngLat;
    const tocada = paradaMaisProxima(tocadas, { latitude, longitude });
    if (!tocada) return;
    setOnibusEscolhidoId(null);
    setParadaEscolhida(tocada.parada);
  }

  function textoDaPrevisao(parada: Parada) {
    if (!detalhes || !trajeto) return null;
    if (parada === trajeto.paradas[0]) return 'A linha começa aqui: sem previsão de chegada.';
    // Com posições velhas, a conta diria que o ônibus está chegando mesmo sem saber.
    if (falhaOnibus) return 'Previsão indisponível agora.';
    if (!onibus) return 'Calculando previsão…';

    const minutos = preverChegada(detalhes, trajeto, parada, onibus, consultadoEm);
    if (minutos === null) return 'Nenhum ônibus a caminho agora.';
    if (minutos < 1) return 'Próximo ônibus: chegando';
    return `Próximo ônibus: cerca de ${Math.round(minutos)} min`;
  }

  function verParadaMaisProxima() {
    if (!posicao || !maisProxima) return;
    camera.current?.fitBounds(limitesDosPontos([posicao, maisProxima.parada]), {
      padding: FOLGA_PARADA_PROXIMA,
      duration: 500,
    });
  }

  let resumoOnibus = `${onibusNoSentido.length} ônibus neste sentido`;
  if (!onibus) resumoOnibus = falhaOnibus ? 'Ônibus indisponíveis' : 'Procurando ônibus…';

  let aviso: string | null = null;
  if (semConexao) aviso = 'Sem conexão com a internet. O mapa pode aparecer incompleto.';
  else if (falhaOnibus) aviso = 'Não foi possível atualizar os ônibus. Tentando de novo…';
  else if (falhaFundo) aviso = 'O mapa de fundo não carregou. A rota continua visível.';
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
              onPress={() => escolherSentido(item.sentido)}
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

        {limitesDaLinha && trajeto && (
          <Mapa
            mapStyle={falhaFundo ? ESTILO_SEM_FUNDO : ESTILO_DO_MAPA}
            onDidFailLoadingMap={() => setFalhaFundo(true)}
            // O norte fica sempre para cima, como as setas dos ônibus esperam.
            touchRotate={false}
            touchPitch={false}
            logo={false}
          >
            <Camera
              ref={camera}
              initialViewState={{ bounds: limitesDaLinha, padding: FOLGA_ROTA }}
            />

            {/* Uma fonte só: entre fontes diferentes, o Android não garante quem fica por cima. */}
            <GeoJSONSource
              id="rota"
              data={desenhoDaRota(trajeto, maisProxima?.parada, posicao)}
              onPress={escolherParada}
            >
              <Layer
                id="rota-trajeto"
                type="line"
                filter={['==', ['get', 'tipo'], 'trajeto']}
                layout={{ 'line-cap': 'round', 'line-join': 'round' }}
                paint={{ 'line-color': linha.cor, 'line-width': 5 }}
              />
              <Layer
                id="rota-paradas"
                type="circle"
                filter={['==', ['get', 'tipo'], 'parada']}
                paint={{
                  'circle-color': '#fff',
                  'circle-radius': ['case', ['get', 'destacada'], 7, 4],
                  'circle-stroke-color': linha.cor,
                  'circle-stroke-width': ['case', ['get', 'destacada'], 6, 3],
                }}
              />
              <Layer
                id="rota-minha-posicao"
                type="circle"
                filter={['==', ['get', 'tipo'], 'minha-posicao']}
                paint={{
                  'circle-color': '#1a73e8',
                  'circle-radius': 7,
                  'circle-stroke-color': '#fff',
                  'circle-stroke-width': 3,
                }}
              />
            </GeoJSONSource>

            {onibusNoSentido.map((item) => (
              <MarcadorOnibus
                key={item.id}
                onibus={item}
                duracaoMs={DURACAO_MOVIMENTO_MS}
                aoTocar={() => escolherOnibus(item.id)}
              />
            ))}
          </Mapa>
        )}
      </View>

      {paradaEscolhida && (
        <Painel
          rotulo="Parada escolhida"
          titulo={paradaEscolhida.nome}
          detalhes={[textoDaPrevisao(paradaEscolhida) ?? '']}
          botao={{ texto: 'Fechar', aoTocar: fecharEscolha }}
        />
      )}

      {onibusEscolhido && (
        <Painel
          rotulo="Ônibus escolhido"
          titulo={`Ônibus ${onibusEscolhido.id}`}
          detalhes={[
            `${onibusEscolhido.velocidadeKmH} km/h · posição das ${formatarHorario(onibusEscolhido.atualizadoEm)}`,
          ]}
          botao={{ texto: 'Fechar', aoTocar: fecharEscolha }}
        />
      )}

      {trajeto && !paradaEscolhida && !onibusEscolhido && (
        <PainelLocalizacao
          situacao={situacao}
          maisProxima={maisProxima}
          previsao={maisProxima && textoDaPrevisao(maisProxima.parada)}
          aoAtivar={() => void ativar()}
          aoVerNoMapa={verParadaMaisProxima}
        />
      )}

      <Text style={styles.fonte}>
        Simulação com posições gravadas · Dados: SMTR / Prefeitura do Rio (CC BY 4.0) ·
        Mapa: OpenFreeMap © OpenMapTiles © OpenStreetMap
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
  fonte: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 48,
    fontSize: 12,
    color: '#4a5b68',
  },
});
