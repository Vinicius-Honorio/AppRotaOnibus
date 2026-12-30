import { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Polyline } from 'react-native-maps';

import { Carregando } from '../components/Carregando';
import { FaixaAviso } from '../components/FaixaAviso';
import { MarcadorDesenhado } from '../components/MarcadorDesenhado';
import { MarcadorOnibus } from '../components/MarcadorOnibus';
import { MensagemErro } from '../components/MensagemErro';
import { Painel } from '../components/Painel';
import { PainelLocalizacao } from '../components/PainelLocalizacao';
import { buscarLinha } from '../services/linhasService';
import { buscarOnibusDaLinha } from '../services/onibusService';
import type {
  Coordenada,
  Linha,
  LinhaDetalhada,
  Onibus,
  Parada,
  Sentido,
} from '../types/transporte';
import { formatarHorario } from '../utils/formatarHorario';
import { paradaMaisProxima } from '../utils/paradaMaisProxima';
import { preverChegada } from '../utils/preverChegada';
import { useMinhaLocalizacao } from '../utils/useMinhaLocalizacao';
import { useSemConexao } from '../utils/useSemConexao';

const INTERVALO_ATUALIZACAO_MS = 10_000;
/** Um pouco menor que o intervalo, para uma animação terminar antes da próxima. */
const DURACAO_MOVIMENTO_MS = 9_500;
/** Evita aproximar demais quando os pontos estão quase juntos. */
const ABERTURA_MINIMA_GRAUS = 0.005;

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
    latitudeDelta: Math.max((norte - sul) * 1.2, ABERTURA_MINIMA_GRAUS),
    longitudeDelta: Math.max((leste - oeste) * 1.2, ABERTURA_MINIMA_GRAUS),
  };
}

export function MapaScreen({ linha, aoVoltar }: Props) {
  const [detalhes, setDetalhes] = useState<LinhaDetalhada | null>(null);
  const [erroLinha, setErroLinha] = useState<'falha' | 'nao-encontrada' | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [onibus, setOnibus] = useState<Onibus[] | null>(null);
  const [falhaOnibus, setFalhaOnibus] = useState(false);
  const [consultadoEm, setConsultadoEm] = useState(0);
  const [sentido, setSentido] = useState<Sentido>('ida');
  const [paradaEscolhida, setParadaEscolhida] = useState<Parada | null>(null);
  const [mapaPronto, setMapaPronto] = useState(false);
  const mapa = useRef<MapView>(null);
  const semConexao = useSemConexao();
  const { situacao, posicao, ativar } = useMinhaLocalizacao();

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

  const regiaoInicial = useMemo(
    () => (detalhes ? regiaoDosPontos(detalhes.trajetos.flatMap(({ pontos }) => pontos)) : null),
    [detalhes],
  );
  const trajeto = detalhes?.trajetos.find((item) => item.sentido === sentido);
  const onibusNoSentido = (onibus ?? []).filter((item) => item.sentido === sentido);
  const maisProxima = trajeto && posicao ? paradaMaisProxima(trajeto.paradas, posicao) : null;
  const ultimaPosicao = Math.max(...onibusNoSentido.map(({ atualizadoEm }) => atualizadoEm));

  function escolherSentido(novo: Sentido) {
    setSentido(novo);
    setParadaEscolhida(null);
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
    // Uma folga maior que a da rota, para os dois pontos não ficarem colados na borda.
    const regiao = regiaoDosPontos([posicao, maisProxima.parada]);
    mapa.current?.animateToRegion({
      ...regiao,
      latitudeDelta: regiao.latitudeDelta * 1.3,
      longitudeDelta: regiao.longitudeDelta * 1.3,
    });
  }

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

        {regiaoInicial && trajeto && (
          <MapView
            ref={mapa}
            style={styles.mapa}
            initialRegion={regiaoInicial}
            toolbarEnabled={false}
            showsUserLocation={posicao !== null}
            showsMyLocationButton={false}
            onMapReady={() => setMapaPronto(true)}
          >
            <Polyline
              key={sentido}
              coordinates={trajeto.pontos}
              strokeColor={linha.cor}
              strokeWidth={5}
            />

            {trajeto.paradas.map((parada, indice) => {
              const destacada = parada === maisProxima?.parada;
              return (
                <MarcadorDesenhado
                  // A key recria o marcador, e a imagem dele, quando o destaque muda.
                  key={`${sentido}-${indice}-${parada.id}-${destacada}`}
                  coordinate={parada}
                  title={parada.nome}
                  description={destacada ? 'Parada mais próxima de você' : undefined}
                  anchor={{ x: 0.5, y: 0.5 }}
                  zIndex={1}
                  onPress={() => setParadaEscolhida(parada)}
                >
                  <View
                    style={[
                      styles.parada,
                      { borderColor: linha.cor },
                      destacada && styles.paradaDestacada,
                    ]}
                  />
                </MarcadorDesenhado>
              );
            })}

            {/* Animar um marcador antes de o mapa ficar pronto pode fechar o app no Android. */}
            {mapaPronto &&
              onibusNoSentido.map((item) => (
                <MarcadorOnibus key={item.id} onibus={item} duracaoMs={DURACAO_MOVIMENTO_MS} />
              ))}
          </MapView>
        )}
      </View>

      {paradaEscolhida && (
        <Painel
          rotulo="Parada escolhida"
          titulo={paradaEscolhida.nome}
          detalhes={[textoDaPrevisao(paradaEscolhida) ?? '']}
          botao={{ texto: 'Fechar', aoTocar: () => setParadaEscolhida(null) }}
        />
      )}

      {trajeto && !paradaEscolhida && (
        <PainelLocalizacao
          situacao={situacao}
          maisProxima={maisProxima}
          previsao={maisProxima && textoDaPrevisao(maisProxima.parada)}
          aoAtivar={() => void ativar()}
          aoVerNoMapa={verParadaMaisProxima}
        />
      )}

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
  paradaDestacada: { width: 24, height: 24, borderRadius: 12, borderWidth: 6 },
  fonte: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 48,
    fontSize: 12,
    color: '#4a5b68',
  },
});
