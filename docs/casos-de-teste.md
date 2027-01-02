# Casos de teste

Comportamento esperado do app, escrito em BDD: **Dado** um contexto, **Quando** algo acontece, **Então** há um resultado.

- Cada caso tem um código fixo (CT-01). O teste automatizado usa o mesmo código no nome.
- **Automatizado** roda no computador, com mapa, GPS, rede e armazenamento simulados. **Manual** é feito no celular.
- Já automatizados, na pasta `testes/`: CT-01 a CT-20 e CT-23 a CT-34.
- Se o comportamento do app mudar, atualize o caso no mesmo PR.

## Funcionalidade: Lista de linhas

Como passageiro, quero encontrar minha linha para abrir o mapa dela.

### CT-01: Ver as linhas disponíveis (automatizado)

```gherkin
Dado que existem as linhas 10, 35 e 60
Quando abro o app
Então vejo o número, o nome e o tipo de cada linha
E vejo o desenho de um ônibus com a quantidade de ônibus agora
E o leitor de tela lê "Linha 10, Santa Cruz - Terminal Alvorada, Expresso, 4 ônibus agora"
```

### CT-02: Buscar por número ou nome (automatizado)

```gherkin
Esquema do Cenário: busca de linhas
  Dado que existem as linhas 10, 35 e 60
  Quando busco por "<busca>"
  Então vejo somente as linhas <linhas>

  Exemplos:
    | busca       | linhas  |
    | 35          | 35      |
    | GENTILEZA   | 60      |
    | alvorada    | 10 e 35 |
    | términal 60 | 60      |
```

### CT-03: Busca sem resultado (automatizado)

```gherkin
Dado que a lista de linhas foi carregada
Quando busco por "999"
Então não vejo nenhuma linha
E vejo o desenho de uma lupa com "Nenhuma linha"
E o leitor de tela lê "Nenhuma linha encontrada para “999”."
```

### CT-04: Falha ao carregar as linhas (automatizado)

```gherkin
Dado que a consulta das linhas falha
Quando abro o app
Então vejo "Não foi possível carregar as linhas."
Quando a consulta volta a funcionar
E toco em "Tentar de novo"
Então vejo as linhas
```

### CT-05: Falha só na contagem de ônibus (automatizado)

```gherkin
Dado que a consulta dos ônibus da linha 35 falha
Quando abro o app
Então vejo a linha 35 sem o desenho e a quantidade de ônibus
E vejo as outras linhas com a quantidade
```

## Funcionalidade: Linhas favoritas

Como passageiro, quero fixar as linhas que mais uso para achá-las rápido.

### CT-06: Marcar e desmarcar uma favorita (automatizado)

```gherkin
Dado que a lista mostra as linhas 10, 35 e 60, nessa ordem
Quando toco na estrela da linha 60
Então a ordem passa a ser 60, 10 e 35
E a estrela da linha 60 fica preenchida
Quando toco de novo na estrela da linha 60
Então a ordem volta a ser 10, 35 e 60
E a estrela da linha 60 fica só com o contorno
```

### CT-07: Favoritas continuam salvas (automatizado)

```gherkin
Dado que marquei a linha 60 como favorita
Quando fecho o app e abro de novo
Então a linha 60 aparece no topo, com a estrela preenchida
```

### CT-08: Falha ao salvar a favorita (automatizado)

```gherkin
Dado que o aparelho não consegue salvar dados
Quando toco na estrela da linha 60
Então vejo "Não foi possível salvar suas favoritas neste aparelho."
```

## Funcionalidade: Mapa da linha

Como passageiro, quero ver a rota e os ônibus para saber onde eles estão.

### CT-09: Trocar o sentido (automatizado)

```gherkin
Dado que abri o mapa da linha 35 no sentido "Terminal Alvorada"
Quando toco em "Terminal Paulo da Portela"
Então vejo o trajeto, as paradas e os ônibus desse sentido
E vejo o desenho de um ônibus com a quantidade nesse sentido
E não vejo os ônibus do outro sentido
```

### CT-10: Falha ao atualizar os ônibus (automatizado)

```gherkin
Dado que o mapa já mostra os ônibus da linha
Quando a próxima atualização falha
Então os ônibus continuam no mapa
E vejo "Não foi possível atualizar os ônibus. Tentando de novo…"
Quando a atualização seguinte funciona
Então o aviso desaparece
```

### CT-11: Linha não encontrada (automatizado)

```gherkin
Dado que a linha escolhida não existe mais
Quando abro o mapa dela
Então vejo "Esta linha não foi encontrada."
Quando toco em "Voltar para a lista"
Então volto para a lista de linhas
```

### CT-12: Sem internet (automatizado)

```gherkin
Dado que o aparelho está sem internet
Quando abro o mapa de uma linha
Então vejo "Sem conexão com a internet. O mapa pode aparecer incompleto."
```

### CT-13: Ônibus sem sinal (automatizado)

```gherkin
Esquema do Cenário: tempo desde a última posição
  Dado que a última posição do ônibus foi há <tempo>
  Quando consulto os ônibus da linha
  Então o ônibus <resultado>

  Exemplos:
    | tempo                 | resultado   |
    | 3 minutos             | aparece     |
    | 3 minutos e 1 segundo | não aparece |
```

### CT-23: Falha ao carregar a linha (automatizado)

```gherkin
Dado que a consulta da linha falha
Quando abro o mapa dela
Então vejo "Não foi possível carregar esta linha."
Quando a consulta volta a funcionar
E toco em "Tentar de novo"
Então vejo o mapa da linha
```

### CT-24: Botão voltar do Android (automatizado)

```gherkin
Dado que abri o mapa de uma linha
Quando uso o botão voltar do Android
Então volto para a lista de linhas
E o app continua aberto
```

### CT-25: Movimento do ônibus (automatizado)

```gherkin
Esquema do Cenário: distância até a nova posição
  Dado que o mapa mostra um ônibus
  Quando ele informa uma posição a <distancia> da anterior
  Então o marcador <resultado>

  Exemplos:
    | distancia  | resultado                  |
    | 500 metros | desliza até a nova posição   |
    | 2 km       | pula direto para ela       |
```

### CT-28: Ver os dados de um ônibus (automatizado)

```gherkin
Dado que o mapa mostra os ônibus da linha
Quando toco em um ônibus
Então vejo o número, a velocidade e o horário da posição dele
Quando toco em uma parada
Então vejo a parada no lugar do ônibus
```

### CT-29: Falha ao carregar o mapa de fundo (automatizado)

```gherkin
Dado que abri o mapa de uma linha
Quando o mapa de fundo não carrega
Então vejo "O mapa de fundo não carregou. A rota continua visível."
E continuo vendo a rota, as paradas e os ônibus
Quando a internet cai e volta
Então o app tenta carregar o mapa de fundo de novo
```

## Funcionalidade: Minha localização

Como passageiro, quero saber qual parada está mais perto de mim.

### CT-14: Ver a parada mais próxima (automatizado)

```gherkin
Dado que abri o mapa de uma linha
Quando toco em "Perto de mim"
E permito o acesso
Então vejo o nome da parada mais próxima no sentido escolhido
E vejo a distância até ela, como "500 m"
E o leitor de tela informa que a distância é em linha reta
```

### CT-15: Negar a permissão (automatizado)

```gherkin
Cenário: o aparelho ainda permite perguntar
  Dado que abri o mapa de uma linha
  Quando toco em "Perto de mim"
  E nego o acesso
  Então vejo "Sem permissão"
  E o leitor de tela lê "Sem permissão para usar sua localização."
  E vejo o botão "Permitir"

Cenário: o aparelho não permite mais perguntar
  Dado que a permissão está bloqueada
  Quando toco em "Perto de mim"
  Então vejo "Permita a localização"
  E o leitor de tela lê "Permita a localização nas configurações do aparelho."
  Quando toco em "Configurações"
  Então as configurações do app são abertas
```

### CT-16: Localização indisponível (automatizado)

```gherkin
Dado que permiti o acesso, mas a localização do aparelho está desligada
Quando abro o mapa de uma linha
Então vejo "Ligue a localização"
E o leitor de tela lê "Localização indisponível. Confira se ela está ligada no aparelho."
Quando ligo a localização
E toco em "Tentar de novo"
Então vejo a parada mais próxima
```

### CT-26: Ver no mapa a parada mais próxima (automatizado)

```gherkin
Dado que o app mostra a parada mais próxima de mim
Quando toco em "Mapa"
Então o mapa se aproxima e mostra a minha posição e a parada
```

## Funcionalidade: Previsão de chegada

Como passageiro, quero saber quanto falta para o próximo ônibus.

### CT-17: Ver a previsão de uma parada (automatizado)

```gherkin
Dado que a velocidade média da linha é 20 km/h
E que o ônibus mais perto está a 2 km da parada, pelo trajeto
E que a posição dele acabou de ser informada
Quando toco na parada
Então vejo "6 min" bem grande, ao lado do desenho de um ônibus
E o leitor de tela lê "Próximo ônibus: cerca de 6 min"
```

### CT-18: Ignorar ônibus que não vão passar (automatizado)

```gherkin
Dado que um ônibus já passou da parada
E que outro ônibus está no sentido contrário
Quando toco na parada
Então vejo "Nenhum a caminho"
E o leitor de tela lê "Nenhum ônibus a caminho agora."
```

### CT-19: Ônibus chegando (automatizado)

```gherkin
Dado que falta menos de 1 minuto para o ônibus chegar
Quando toco na parada
Então vejo "Chegando" bem grande
E o leitor de tela lê "Próximo ônibus: chegando"
```

### CT-20: Sem previsão possível (automatizado)

```gherkin
Cenário: primeira parada
  Quando toco na primeira parada do trajeto
  Então vejo "Começa aqui"
  E o leitor de tela lê "A linha começa aqui: sem previsão de chegada."

Cenário: falha ao atualizar
  Dado que a atualização dos ônibus falhou
  Quando toco em uma parada que não é a primeira
  Então vejo "Sem previsão"
  E o leitor de tela lê "Previsão indisponível agora."
```

### CT-27: Fechar a parada escolhida (automatizado)

```gherkin
Dado que toquei em uma parada e vejo a previsão dela
Quando toco em "Fechar"
Então a previsão desaparece
E volto a ver o painel de localização
```

## Funcionalidade: Passo a passo

Como pessoa que abre o app pela primeira vez, quero ver em desenhos como ele funciona.

### CT-30: Ver o passo a passo na primeira abertura (automatizado)

```gherkin
Dado que nunca abri o app neste aparelho
Quando abro o app
Então vejo, um por vez, os passos "Sua linha", "No mapa", "Quanto falta" e "Favorita"
E o leitor de tela lê a explicação completa de cada um
Quando toco em "Começar" no último passo
Então vejo a lista de linhas
Quando fecho o app e abro de novo
Então vejo direto a lista de linhas
```

### CT-31: Pular o passo a passo (automatizado)

```gherkin
Dado que o passo a passo está aberto
Quando toco em "Pular"
Então vejo a lista de linhas
Quando fecho o app e abro de novo
Então vejo direto a lista de linhas
```

### CT-32: Voltar um passo (automatizado)

```gherkin
Cenário: do segundo passo
  Dado que estou no segundo passo
  Quando toco em "‹" ou uso o botão voltar do Android
  Então volto para o primeiro passo

Cenário: do primeiro passo
  Dado que estou no primeiro passo
  Quando uso o botão voltar do Android
  Então vejo a lista de linhas
  E o app continua aberto
```

### CT-33: Rever o passo a passo pela ajuda (automatizado)

```gherkin
Dado que já vi o passo a passo
Quando toco em "?" na lista de linhas
Então vejo o passo a passo desde o primeiro passo
Quando toco em "Pular"
Então volto para a lista de linhas
```

### CT-34: Falha ao ler ou salvar que já vi (automatizado)

```gherkin
Cenário: falha ao ler
  Dado que o aparelho não consegue ler os dados salvos
  Quando abro o app
  Então vejo direto a lista de linhas

Cenário: falha ao salvar
  Dado que o aparelho não consegue salvar dados
  Quando toco em "Pular" no passo a passo
  Então vejo a lista de linhas
```

## Verificação no celular

### CT-21: Desenho e movimento no mapa (manual)

```gherkin
Dado que abri o mapa de uma linha no celular
Quando observo o mapa por 1 minuto
Então a rota, as paradas e os ônibus aparecem completos
E os ônibus deslizam até a nova posição, sem piscar
```

### CT-22: Localização e internet reais (manual)

```gherkin
Cenário: permissão
  Dado que o app ainda não tem permissão de localização
  Quando toco em "Perto de mim" e permito o acesso
  Então minha posição aparece no lugar certo do mapa

Cenário: modo avião
  Dado que abri o mapa de uma linha
  Quando ligo o modo avião
  Então vejo o aviso de falta de internet
  Quando desligo o modo avião
  Então o aviso desaparece
```
