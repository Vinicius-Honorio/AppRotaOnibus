import { Fragment, useEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Polyline } from 'react-native-maps';

import { IconeOnibus } from '../components/IconeOnibus';
import { MarcadorDesenhado } from '../components/MarcadorDesenhado';
import { buscarLinha } from '../services/linhasService';
import { buscarOnibusDaLinha } from '../services/onibusService';
import type { Coordenada, Linha, LinhaDetalhada, Onibus, Sentido } from '../types/transporte';

const INTERVALO_ATUALIZACAO_MS = 5000;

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
  const [onibus, setOnibus] = useState<Onibus[]>([]);
  const [sentido, setSentido] = useState<Sentido>('ida');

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
      const encontrada = await buscarLinha(linha.id);
      if (ativo) setDetalhes(encontrada);
    }

    async function atualizarOnibus() {
      const encontrados = await buscarOnibusDaLinha(linha.id);
      if (ativo) setOnibus(encontrados);
    }

    void carregarLinha();
    void atualizarOnibus();
    const intervalo = setInterval(() => void atualizarOnibus(), INTERVALO_ATUALIZACAO_MS);

    return () => {
      ativo = false;
      clearInterval(intervalo);
    };
  }, [linha.id]);

  const regiaoInicial = useMemo(
    () => (detalhes ? regiaoDosPontos(detalhes.trajetos.flatMap(({ pontos }) => pontos)) : null),
    [detalhes],
  );
  const trajeto = detalhes?.trajetos.find((item) => item.sentido === sentido);
  const onibusNoSentido = onibus.filter((item) => item.sentido === sentido);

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
          <Text style={styles.detalhe}>{onibusNoSentido.length} ônibus neste sentido</Text>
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

      <View style={styles.mapa}>
        {regiaoInicial && trajeto && (
          <MapView style={styles.mapa} initialRegion={regiaoInicial} toolbarEnabled={false}>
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

            {onibusNoSentido.map((item) => {
              const paraEsquerda = (item.direcaoGraus ?? 0) > 180;
              return (
                <Fragment key={item.id}>
                  {/* A seta gira em um marcador separado para o ônibus ficar sempre em pé. */}
                  {item.direcaoGraus !== null && (
                    <MarcadorDesenhado
                      coordinate={item}
                      anchor={{ x: 0.5, y: 0.5 }}
                      flat
                      rotation={item.direcaoGraus}
                      zIndex={2}
                      tappable={false}
                    >
                      <View style={styles.direcao}>
                        <View style={styles.seta} />
                      </View>
                    </MarcadorDesenhado>
                  )}
                  <MarcadorDesenhado
                    // A key recria o marcador, e a imagem dele, quando o ônibus vira de lado.
                    key={paraEsquerda ? 'esquerda' : 'direita'}
                    coordinate={item}
                    title={`Ônibus ${item.id}`}
                    description={`${item.velocidadeKmH} km/h`}
                    anchor={{ x: 0.5, y: 0.5 }}
                    zIndex={3}
                  >
                    <IconeOnibus paraEsquerda={paraEsquerda} />
                  </MarcadorDesenhado>
                </Fragment>
              );
            })}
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
  direcao: { width: 80, height: 80, alignItems: 'center' },
  seta: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderBottomWidth: 14,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#12324a',
  },
  fonte: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 48,
    fontSize: 12,
    color: '#4a5b68',
  },
});
