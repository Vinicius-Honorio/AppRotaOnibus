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
import { Icone, type NomeIcone } from '../components/Icone';
import { MarcadorOnibus } from '../components/MarcadorOnibus';
import { MensagemErro } from '../components/MensagemErro';
import { Painel, type Previsao } from '../components/Painel';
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
import { CANTO, CORES, TEXTO, TOQUE_MINIMO } from '../utils/tema';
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

  function previsaoNaParada(parada: Parada): Previsao | null {
    if (!detalhes || !trajeto) return null;
    if (parada === trajeto.paradas[0]) {
      return {
        icone: 'onibus',
        curto: 'Começa aqui',
        completo: 'A linha começa aqui: sem previsão de chegada.',
      };
    }
    // Com posições velhas, a conta diria que o ônibus está chegando mesmo sem saber.
    if (falhaOnibus) {
      return { icone: 'alerta', curto: 'Sem previsão', completo: 'Previsão indisponível agora.' };
    }
    if (!onibus) {
      return { icone: 'relogio', curto: 'Calculando…', completo: 'Calculando previsão…' };
    }

    const minutos = preverChegada(detalhes, trajeto, parada, onibus, consultadoEm);
    if (minutos === null) {
      return {
        icone: 'onibus',
        curto: 'Nenhum a caminho',
        completo: 'Nenhum ônibus a caminho agora.',
      };
    }
    if (minutos < 1) {
      return {
        icone: 'onibus',
        curto: 'Chegando',
        completo: 'Próximo ônibus: chegando',
        destaque: true,
      };
    }
    const arredondado = Math.round(minutos);
    return {
      icone: 'onibus',
      curto: `${arredondado} min`,
      completo: `Próximo ônibus: cerca de ${arredondado} min`,
      destaque: true,
    };
  }

  function verParadaMaisProxima() {
    if (!posicao || !maisProxima) return;
    camera.current?.fitBounds(limitesDosPontos([posicao, maisProxima.parada]), {
      padding: FOLGA_PARADA_PROXIMA,
      duration: 500,
    });
  }

  const previsaoEscolhida = paradaEscolhida && previsaoNaParada(paradaEscolhida);

  // A tela mostra só o essencial; o leitor de tela recebe a frase completa.
  let resumoOnibus = {
    curto: String(onibusNoSentido.length),
    completo: `${onibusNoSentido.length} ônibus neste sentido`,
  };
  if (!onibus) {
    resumoOnibus = falhaOnibus
      ? { curto: 'Sem dados', completo: 'Ônibus indisponíveis' }
      : { curto: 'Procurando…', completo: 'Procurando ônibus…' };
  }

  let aviso: { texto: string; icone?: NomeIcone } | null = null;
  if (semConexao) {
    aviso = {
      texto: 'Sem conexão com a internet. O mapa pode aparecer incompleto.',
      icone: 'sem-internet',
    };
  } else if (falhaOnibus) {
    aviso = { texto: 'Não foi possível atualizar os ônibus. Tentando de novo…' };
  } else if (falhaFundo) {
    aviso = { texto: 'O mapa de fundo não carregou. A rota continua visível.', icone: 'mapa' };
  } else if (onibus && onibusNoSentido.length === 0) {
    aviso = { texto: 'Nenhum ônibus neste sentido agora.', icone: 'onibus' };
  }

  return (
    <View style={styles.tela}>
      <View style={styles.cabecalho}>
        <Pressable
          onPress={aoVoltar}
          accessibilityRole="button"
          accessibilityLabel="Voltar para a lista de linhas"
          style={({ pressed }) => [styles.voltar, pressed && styles.pressionado]}
        >
          <Icone nome="voltar" tamanho={32} />
        </Pressable>
        <View style={[styles.numero, { backgroundColor: linha.cor }]}>
          <Text style={[styles.numeroTexto, { color: linha.corTexto }]}>{linha.numero}</Text>
        </View>
        <View style={styles.descricao}>
          <Text style={styles.nome}>{linha.nome}</Text>
          <View style={styles.detalhes}>
            <View style={styles.detalhe} accessible accessibilityLabel={resumoOnibus.completo}>
              <Icone nome="onibus" tamanho={24} />
              <Text style={styles.quantidade}>{resumoOnibus.curto}</Text>
            </View>
            {onibusNoSentido.length > 0 && (
              <View
                style={styles.detalhe}
                accessible
                accessibilityLabel={`Última posição: ${formatarHorario(ultimaPosicao)}`}
              >
                <Icone nome="relogio" tamanho={20} cor={CORES.textoSuave} />
                <Text style={styles.horario}>{formatarHorario(ultimaPosicao)}</Text>
              </View>
            )}
          </View>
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
              accessibilityLabel={`Para ${item.destino}`}
              accessibilityState={{ selected: selecionado }}
              style={[styles.sentido, selecionado && styles.sentidoSelecionado]}
            >
              <Icone
                nome="avancar"
                tamanho={24}
                cor={selecionado ? CORES.destaque : CORES.principal}
              />
              <Text style={[styles.sentidoTexto, selecionado && styles.sentidoTextoSelecionado]}>
                {item.destino}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {aviso && !erroLinha && <FaixaAviso {...aviso} />}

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
            icone="buscar"
            iconeBotao="voltar"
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
          icone="parada"
          titulo={paradaEscolhida.nome}
          previsao={previsaoEscolhida}
          descricao={[
            `Parada escolhida: ${paradaEscolhida.nome}`,
            ...(previsaoEscolhida ? [previsaoEscolhida.completo] : []),
          ].join('. ')}
          botao={{ icone: 'fechar', texto: 'Fechar', aoTocar: fecharEscolha }}
        />
      )}

      {onibusEscolhido && (
        <Painel
          icone="onibus"
          titulo={`Ônibus ${onibusEscolhido.id}`}
          detalhes={[
            { texto: `${onibusEscolhido.velocidadeKmH} km/h` },
            { icone: 'relogio', texto: formatarHorario(onibusEscolhido.atualizadoEm) },
          ]}
          descricao={`Ônibus escolhido: ${onibusEscolhido.id}. ${onibusEscolhido.velocidadeKmH} km/h. Posição das ${formatarHorario(onibusEscolhido.atualizadoEm)}`}
          botao={{ icone: 'fechar', texto: 'Fechar', aoTocar: fecharEscolha }}
        />
      )}

      {trajeto && !paradaEscolhida && !onibusEscolhido && (
        <PainelLocalizacao
          situacao={situacao}
          maisProxima={maisProxima}
          previsao={maisProxima && previsaoNaParada(maisProxima.parada)}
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
  tela: { flex: 1, backgroundColor: CORES.fundo },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 48,
    paddingBottom: 12,
    paddingLeft: 4,
    paddingRight: 16,
  },
  voltar: {
    width: TOQUE_MINIMO,
    height: TOQUE_MINIMO,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressionado: { opacity: 0.6 },
  numero: {
    minWidth: 60,
    minHeight: 60,
    paddingHorizontal: 8,
    borderRadius: CANTO,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numeroTexto: { fontSize: 28, fontWeight: '700' },
  descricao: { flex: 1, marginLeft: 12 },
  nome: { fontSize: 16, fontWeight: '600', color: CORES.texto },
  detalhes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 16,
    marginTop: 4,
  },
  detalhe: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  quantidade: { fontSize: TEXTO.normal, fontWeight: '700', color: CORES.texto },
  horario: { fontSize: 16, color: CORES.textoSuave },
  sentidos: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  sentido: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: TOQUE_MINIMO,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: CANTO,
    backgroundColor: CORES.fundoSuave,
  },
  sentidoSelecionado: { backgroundColor: CORES.principal },
  sentidoTexto: { flex: 1, fontSize: 16, fontWeight: '600', color: CORES.texto },
  sentidoTextoSelecionado: { color: CORES.textoSobrePrincipal },
  mapa: { flex: 1 },
  fonte: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 48,
    fontSize: 12,
    color: CORES.textoSuave,
  },
});
