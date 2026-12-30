# Dados da simulação

- `linhas.json`: nome, trajeto e paradas das linhas 10, 35 e 60 do BRT, tirados do [GTFS do Rio de Janeiro](https://dados.mobilidade.rio/gtfs/schedule). Quando a linha tem mais de um trajeto no mesmo sentido, foi usado o mais frequente.
- `gravacao-brt.json`: cerca de 20 minutos de posições reais dessas linhas, gravadas em 24/12/2026 na [API de posições do BRT](https://dados.mobilidade.rio/gps/brt). O app repete a gravação em ciclo; não são posições ao vivo.

Da gravação foram retirados as placas, os veículos sem linha, as posições antigas e as que estavam a mais de 300 metros do trajeto.

A `velocidadeMediaKmH` de cada linha foi calculada com essa mesma gravação (distância percorrida no trajeto dividida pelo tempo, com as paradas) e serve para estimar a chegada dos ônibus.

Fonte: Secretaria Municipal de Transportes (SMTR), Prefeitura do Rio de Janeiro. Licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.pt-br).
