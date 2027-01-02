# Torneio Carmesim (protótipo 0.13.0)

Auto-batalha em arena para até 8 jogadores, inspirada nas regras dos mapas custom de Blood Tournament (WC3).
Nomes, unidades e visual são originais, então dá para publicar sem problema de direitos.

## Arquivos
- `index.html`: desenho da arena (sprites 2D com Three.js), menus e interface
- `opcoes.js`: opções pessoais (áudio, vídeo, interface), gerenciador de som e créditos
- `rede.js`: modo online (PeerJS/WebRTC), lista de salas e troca de líder
- `sprites.js`: sprites em pixel art de todos os personagens, desenhados por código (32 personagens × 4 quadros)
- `core.js`: regras, dados das facções e heróis, simulação das lutas
- `assets/`: fotos e sons dos heróis e `arte.js` (a sua arte desenhada dos personagens, embutida). Tudo precisa ir junto no zip
- `assets/cenario.js`: cenário, efeitos e ícones desenhados. O que faltar usa o desenho antigo
- `assets/mare.js`: sprites e efeitos da Maré Primordial

## Regras (tiradas dos mapas)
- De 2 a 8 participantes, entre pessoas e bots; com 8, são 7 rodadas 1x1 em rodízio (todo mundo enfrenta todo mundo uma vez).
- Ouro por rodada: 100, 100, 125, 150, 175, 200, 300. Tropas compradas são permanentes.
- Pontos: vitória 3, empate 1, derrota 0. Definem a chave final. Empate: Sangue ganho nas 7 rodadas, confronto direto (se forem só dois), sorteio do início.
- Sangue por rodada = valor do exército + valor das unidades que você matou. O vencedor ganha também 120/90/60 (rodadas 1 a 3)
  e metade do valor das tropas compradas que terminaram vivas em campo, até 30% do exército.
- Sangue disponível (para gastar) e Sangue acumulado (histórico) são contas separadas: gastar nunca piora a classificação.
- Compensação: quem está abaixo de 88% da mediana recebe 40% da diferença, até 25% do ganho mediano da rodada.
- Venda de batalhões: 75% do Ouro, só na preparação, com desfazer. Campeões não podem ser vendidos.
- Rodadas bônus (após a 2ª e a 5ª): camponeses, Invasão dos Mortos ou Caçada ao Chefe (só na segunda).
- Torneio final: campeões comprados com Sangue (2 de aluguel para todos + 4 próprios de cada facção); chave 1x8, 4x5, 2x7, 3x6; quartas, semi e final. Quem perde disputa do 3º ao 8º lugar, ao mesmo tempo.
- Até 140 unidades em campo por lado, na ordem dos quadrados (coluna da frente primeiro, de cima para baixo), sem diferença entre campeões e tropas. O resto entra como reforço pelo fundo.

## Heróis
- Escolha 1 herói + qualquer facção. O herói não luta: constrói e assiste da beira da arena.
- O jogador solta o poder 1 vez por luta (botão embaixo ou tecla Q) e escolhe a área com o mouse.
- Miguel Jackinho Travesso: área 5×5 quadrados, trava os inimigos ali por 2s e depois deixa eles 25% mais lentos para atacar por mais 2s.
- I.G.O.R: mapa todo. Tira 1 de 4 cartas (25% cada): tropa básica extra; +12% ataque ou vida por 6s; rouba 10% do ouro do inimigo (mín. 15); ou rouba 3% do Sangue dele depois da luta (mín. 30, máx. 150).
- Axé Rosa: área 4×4 quadrados, durante 5s caem 2 códigos por inimigo da área (mín. 10, máx. 24), 28 de dano (50 a partir da Rodada 6) em quem estiver no quadrado. Toca um dos 4 áudios, sorteado.
- Bots soltam o poder sozinhos onde há mais inimigos.
- Na tela de escolha, o som do herói toca só no clique, no máximo 1 vez a cada 20s por herói.

## Posicionamento
- Grade de 8 colunas × 12 linhas por jogador. Cada compra ocupa 1 quadrado e vira o batalhão inteiro no combate.
- Faixa dourada = frente. Arraste um batalhão (ou clique nele e depois no destino) para remanejar em qualquer preparação. A preparação tem 5s a mais.

## Melhorias em relação aos mapas
- Botão "Pronto" para pular a espera (voto -r do Reloaded), "Desfazer" compra.
- Prévia do exército na arena durante a preparação.
- Compensação de Sangue para quem está atrás (opcional).
- Bot assume o exército de quem cair da partida, e a pessoa volta para a mesma vaga entrando com o mesmo código no mesmo navegador.
- Fúria após 35s (+8% de dano por segundo, curas pela metade) de luta: impede batalhas eternas (ex.: curandeiros se curando para sempre).
- Velocidade 1x/2x/3x e lutas em paralelo no torneio final (no mapa eram uma por vez).

## Jogar com amigos (online)
O modo online não funciona dentro do Claude (o navegador bloqueia WebRTC ali). Hospede os arquivos:

**itch.io (recomendado, grátis)**
1. Crie conta em itch.io > Dashboard > Create new project.
2. Kind of project: HTML. Envie `torneio-carmesim.zip` (com a pasta assets) e marque "This file will be played in the browser".
3. Viewport 1280x760, marque "Fullscreen button". Visibility: Draft ou Restricted (só quem tem o link).
4. Abra o link, um jogador vai em "Jogar Online", clica "Criar sala" e passa o código de 4 letras; os outros entram com o código ou pela lista de salas.

**Netlify Drop (mais rápido)**: abra app.netlify.com/drop e arraste a pasta com `index.html`, `core.js`, `sprites.js`, `opcoes.js`, `rede.js` e `assets`.

**GitHub Pages**: suba os arquivos (com `sprites.js`, `opcoes.js`, `rede.js` e a pasta `assets`) num repositório e ative Pages em Settings > Pages.

Dicas: o jogo roda no navegador do líder, então ele precisa deixar a aba aberta e visível. Se ele sair, outro jogador assume.

## Novidades da versão 0.13.0
- **Facção nova: Maré Primordial**, com 5 tropas, 4 campeões, 3 melhorias e cenário de fundo do mar.
  Tropas: Lanceiros Sapagob (saltam no Avanço agressivo), Peixes Cuspidores (podem atordoar), Traíras de Guerra (atacam pelo flanco), Guardiões Cascudos (resistem a ataque à distância) e Xamãs das Marés (curam).
  Campeões: Peixe-Diabo (enfraquece), Sacerdote do Cardume (cura 4 por vez), Naga das Correntes (onda que empurra) e Cachalote Ancestral (assusta).
  Melhorias: Ataque das Piranhas, Formação de Cardume e Bênção das Marés. Valem também para os campeões da facção.
- Os números partiram do documento da facção e foram ajustados por simulação. Controles (`MARE`, no começo do `core.js`): quem sai de um atordoamento, medo ou empurrão fica 3s sem sofrer outro da Maré. Chefes são imunes ao medo, ao jato e ao empurrão.
- **Arte provisória**: o Peixe-Diabo usa a Traíra em roxo, com uma lanterna na testa. Quando a arte vier, ponha a pasta `Anglerfish...` junto das outras e rode `ferramentas/montar-mare.py` de novo.
- **Reequilíbrio com 5 facções**: Lanceiros de Ferro, Escudos de Torre, Guardiões de Raiz e preços de alguns campeões de todas as facções.
  Medido em 120 partidas de bots. Rodadas vencidas: Ferro 50%, Cinza 48%, Pálida 48%, Verde 52%, Maré 51%. Títulos por vaga (o justo é 12,5%): 13%, 11%, 15%, 12% e 11%.
  Ainda desigual: Ferro vence Verde em 67% das rodadas e perde da Pálida em 69% das lutas da final; Ferro e Maré são mais fortes na 1ª rodada.

## Novidades da versão 0.12.3
- **Equilíbrio das facções**, medido em 300 partidas de bots antes e depois. Títulos antes: Ferro 21%, Cinza 17%, Pálida 11%, Verde 2%. Depois: 12%, 12%, 16% e 9%.
- Ferro: Clérigas e Balistas mais fortes, melhorias melhores, campeões mais fracos. Cinza: Lança-machados, Brutamontes, Lobeiros e melhorias um pouco mais fracos, campeões mais fortes. Pálida e Verde: tropas e campeões mais fortes.
- Axé Rosa: 50 de dano por código a partir da Rodada 6 (era 42).

## Novidades da versão 0.12.2
- **Campo maior**: até 140 unidades por lado começam em campo (eram 70).
- **Ordem de entrada**: segue os quadrados da preparação. Campeões não passam mais na frente das tropas.
- **Online**: a sala do líder não some quando a aba dele fica escondida. O aviso de erro agora diz se a sala não existe ou se a rede bloqueou a ligação.

## Novidades da versão 0.12.1
- **Axé Rosa** mais forte: cada código causa 28 de dano (era 8) e 42 a partir da Rodada 6 (era 12).
- **Miguel**: a lentidão depois da trava dura 2s, como diz a regra. Antes durava 4s por engano.
- **Última resistência**: basta eliminar 40% do exército rival (era 70%).

## Novidades da versão 0.12
- **Menu principal** só com Jogar Solo, Jogar Online, Bestiário, Opções e Créditos. A preparação da partida ganhou telas próprias.
- **Opções** (também durante a partida, sem pausar): 5 canais de áudio, resolução interna, tela cheia, gama, brilho, 4 qualidades com ajuste fino, limite de FPS e interface. Tudo fica salvo no navegador de cada jogador.
- **Só 2D**: os modelos 3D, o botão que trocava o visual e o giro da câmera saíram.
- **Áudio**: músicas, golpes e efeitos são provisórios, criados por código. Para trocar por arquivos, ponha o `.mp3` em `assets/` e aponte em `SONS` ou `MUSICA`, no `opcoes.js`.
- **Sala online**: cada pessoa escolhe cor, herói e facção (ou sorteia) e marca "Estou pronto". Só o líder inicia, e só com todos prontos. Mudar vagas, velocidade ou regras pede a confirmação de todos de novo.
- **De 2 a 8 participantes**. Com número ímpar, quem sobra na rodada enfrenta a "sombra" do exército de outro jogador. Na chave final, quem fica sem rival passa.
- **Lista de salas**: até 12 salas abertas por vez aparecem para todos. As outras funcionam por código.
- **Troca de líder**: se o líder sair ou cair, na sala ou na partida, assume a pessoa conectada que entrou primeiro.
- Online testado só com conexão simulada entre abas, ainda não pela internet de verdade.
Se alguém não conseguir conectar (rede de empresa/faculdade com NAT restrito), vai precisar de um servidor TURN.
- Correções de tela (31/12): botões de ordem inteiros na loja, poderes do herói sem cobrir a lista de lutas, mensagens antigas que não voltam mais e nomes completos no placar.
- `ferramentas/equilibrio/`: simulador de partidas só de bots, para medir o equilíbrio.

## Encaixar as imagens novas (grupos B a G)
1. Ponha os PNG em `imagens-novas/`, com os nomes dos prompts (`B1-piso-castelo.png`, `C3-torre.png`...). Pode ser só uma parte.
2. Rode `python3 ferramentas/encaixar-imagens.py imagens-novas assets/cenario.js conferencia.png` (precisa de Pillow, numpy e scipy).
3. Ele limpa o fundo, separa os quadros, acerta o tamanho, costura as emendas dos pisos, avisa o que ficou estranho e monta a folha `conferencia.png`.
- Tamanho no jogo, grade e velocidade de cada imagem ficam em `ferramentas/itens.json`.

## Versão 0.11
- **Economia nova** (números em `ECON`, no começo do `core.js`): bônus menores, limite nos sobreviventes, compensação pela mediana, pontos separados do Sangue, venda de batalhões.
- **Funções das tropas**: tanque, infantaria, cavalaria, infiltrador, atirador, curandeiro, suporte e artilharia agora se movem e escolhem alvo de jeitos diferentes (`ROLES` e `AI`). Vida, dano e custo não mudaram.
- **Ordens militares** no topo da loja: Avanço agressivo, Manter formação (padrão), Proteger retaguarda (`ORDERS`).
- **Modificadores de arena** nas rodadas 3 e 5 (`MODS`), **eventos bônus** variados (`HORDES`, `BOSS`), **objetivos** na rodada 4 (`OBJ`), **Mercador errante** na rodada 6, desligado por padrão (`MERCH`).
- **Disputa de lugares** de 3º a 8º, **revanche** com confirmação, **reconexão**, **opções de sala** e **reações** (tecla T).
- Base pronta para magias futuras (`SPELLS`), ainda sem nenhuma magia.
- (Mudou na 0.12) Se o anfitrião fechasse a aba, a partida acabava. Agora outro jogador assume.
- Testes: `node ferramentas/testes.js` (26 testes de regras).

## Versão 0.10
- Pacote "Itens extras" no jogo: pisos, muralha, torre, árvores, lava, bichinhos, efeitos de luta, cartas do I.G.O.R, ícones, logo e telas de fundo.
- 78 dos 79 itens. Falta só o espantalho (C29), que veio cortado; sangramento (F9) e arranhão duplo (F10) foram completados com os quadros que vieram.
- `imagens-novas/` tem as imagens já limpas e com o nome certo; o pacote original está em `sprites-originais/Itens-extras.rar`. Quem consertou as folhas fatiadas foi `ferramentas/remontar-itens-extras.py`.

## Versão 0.9
- Topo direito só com ações: **Desfazer**, **Pronto**, **Velocidade** (1×/2×/3×) e **Menu** (tecla M).
- Dentro do Menu: volume, gráfico (Sprites ou Modelos 3D, efeitos ligados ou não), jogo (loja automática, velocidade da câmera, como jogar) e sair do jogo.
- **Loja** (tecla L) e **Placar** (tecla P) ficam na esquerda e dividem o mesmo espaço: abrir um fecha o outro. As teclas antigas (B e Tab) saíram.
- Sprites novos do pacote "Campeões, Heróis e Unidades": 18 campeões, 3 heróis, 8 bichos do Petlove e 3 camponeses, com quadros de parado, andando, atacando, atordoado, conjurando e comemorando.
- Auras no chão (velocidade, ataque, cura, proteção), projéteis, impactos, curas e poderes dos heróis desenhados.
- As 20 tropas básicas também ganharam sprites novos (pacote "Todas as Facções"), com projéteis, impactos e curas próprios.

## Versão 0.8
- Botão **Sair** no topo: pergunta antes ("a partida não será salva") e volta para o menu.
- **Loja** (tecla B) e **Placar** (tecla Tab) abrem e fecham. Abrem sozinhos na estratégia, fecham sozinhos no combate, e dá para abrir quando quiser.
- I.G.O.R: a magia mostra 4 cartas; o roubo de ouro ou Sangue sempre desconta do adversário (se ele não tiver, fica devendo e desconta da próxima renda); toca o áudio Smoke quando é escolhido no menu.
- **Petlove** (só o I.G.O.R): 180 de Sangue, 1 vez por partida, durante a luta (botão roxo ou tecla E). Vêm 2 bichos sorteados entre os 8, lutam 15s e vão embora. Cada um tem seu especial (ver Bestiário).
- **Modo visual "Arte"** (padrão): usa os sprites que você mandou, com 6 quadros de animação e um anel da cor do time no chão. O botão Visual (tecla V) alterna Arte → Pixel → 3D. Quem ainda não tem arte (balistas, campeões novos, camponeses) aparece em pixel art.
- Bestiário mostra a arte desenhada e ganhou a seção do Petlove.

## Versão 0.7
- Cenários: cada metade da arena ganha o cenário da facção de quem está ali, no chão e em volta.
  Legião de Ferro = castelo (muralhas, torres, portão, guardas patrulhando), Clã Cinzento = terra árida tribal (dunas, cactos, totens, tendas, fogueiras, abutres),
  Corte Pálida = terras mortas infernais (árvores mortas, poças de lava com brasas, túmulos, ossos, espinhos, morcegos),
  Círculo Verde = floresta (árvores, arbustos, cogumelos, flores, cervos e coelhos passando, fadinhas voando até por cima da arena).
  Na rodada bônus o lado dos camponeses vira uma fazenda. O coliseu central da final ganha só o chão de cada lado.
- Campeões novos: 2 de aluguel baratos para qualquer facção (Mercenários 120, Caçadores de Recompensa 150) e 4 próprios por facção:
  Ferro: Paladino Grão-Mestre 275, Catapulta Rubra 400, Grifos Reais 500, Colosso de Aço 700.
  Cinzento: Grande Xamã 300, Chefe de Guerra 625, Serpe do Deserto 950, Titã 1125.
  Pálida: Ritualista 200, Lich Ancestral 400, Abominação 575, Dragão de Ossos 775.
  Verde: Rainha das Fadas 350, Centauras Arqueiras 525, Urso Guardião 650, Ancião da Floresta 1300.
  O Arauto Rubro saiu. Cada campeão tem sprite próprio e descrição no Bestiário.
- Balanceamento: custos acertados simulando centenas de lutas do torneio final e partidas inteiras com 8 bots, até cada facção ganhar o torneio numa proporção parecida.
- Verificado: nenhuma unidade nasce fora da arena ou do lado errado, em todas as arenas e com a grade cheia.

## Versão 0.6.2
- A prévia do exército na tela de preparação agora mostra o sprite certo de cada tropa (antes aparecia sempre o camponês).

## Versão 0.6.1
- Carniçal redesenhado (sprite e 3D): ossos à mostra, orelhonas, unhas enormes e um bundão de silicone.
- Bestiário no menu: todas as unidades, campeões, camponeses e heróis com sprite animado, números e uma descrição de cada.

## Versão 0.6
- Todos os personagens viraram sprites em pixel art (tropas das 4 facções, campeões, camponeses e os 3 heróis), com quadros de parado, andando e atacando. A parte colorida de cada um pega a cor do jogador.
- Botão "Visual" no topo (ou tecla V) troca entre sprites e os modelos 3D antigos. A escolha fica salva.
- Ícones dos sprites na loja e na escolha de facção. Folha com todos: Torneio-Carmesim-sprites.png
- Corrigido o texto "Na grade" que ficava por cima do card de baixo na loja.

## Versão 0.5
- Números da ficha de calibragem 0.5 revisada aplicados: economia (bônus 350/250/150, doação 88%/22%), Fúria, os 3 heróis, todas as tropas, melhorias, campeões e o Camponês Possuído. O Colosso recebe 15% menos dano.

## Versão 0.4
- Todo mundo ouve todos os poderes, sobrepostos; cada uso sorteia 1 dos 4 áudios do herói (I.G.O.R usa som sintético de cartas).
- Campeões comprados com Sangue também são posicionados na grade (1 quadrado cada).
- Primeira compra com Sangue (antes das quartas) tem 30s a mais.
- Números completos para calibrar: Torneio-Carmesim-ficha-de-calibragem.pdf
