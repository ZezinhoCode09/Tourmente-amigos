# Torneio Carmesim (protótipo 0.7)

Auto-batalha em arena para até 8 jogadores, inspirada nas regras dos mapas custom de Blood Tournament (WC3).
Nomes, unidades e visual são originais, então dá para publicar sem problema de direitos.

## Arquivos
- `index.html`: gráficos (Three.js low poly), interface e modo online (PeerJS/WebRTC)
- `sprites.js`: sprites em pixel art de todos os personagens, desenhados por código (32 personagens × 4 quadros)
- `core.js`: regras, dados das facções e heróis, simulação das lutas
- `assets/`: fotos e sons dos heróis (precisam ir junto no zip)

## Regras (tiradas dos mapas)
- 8 jogadores; 7 rodadas 1x1 em rodízio (todo mundo enfrenta todo mundo uma vez).
- Ouro por rodada: 100, 100, 125, 150, 175, 200, 300. Tropas compradas são permanentes.
- Sangue por rodada = valor do exército + valor das unidades que você matou + bônus do vencedor
  (valor do que sobrou vivo + 600/400/200 nas rodadas 1 a 3), igual ao Blood Tournament v1.2b.
- Rodadas bônus (após a 2ª e a 5ª): ondas de camponeses, cada abate vale Sangue.
- Torneio final: campeões comprados com Sangue (2 de aluguel para todos + 4 próprios de cada facção); chave 1x8, 4x5, 2x7, 3x6; quartas, semi e final.
- Até 55 unidades em campo por lado; o resto entra como reforço (como no mapa original).

## Heróis
- Escolha 1 herói + qualquer facção. O herói não luta: constrói e assiste da beira da arena.
- O jogador solta o poder 1 vez por luta (botão embaixo ou tecla Q) e escolhe a área com o mouse.
- Miguel Jackinho Travesso: área 5×5 quadrados, trava os inimigos ali por 2s e depois deixa eles 25% mais lentos para atacar por mais 2s.
- I.G.O.R: mapa todo. Tira 1 de 4 cartas (25% cada): tropa básica extra; +12% ataque ou vida por 6s; rouba 10% do ouro do inimigo (mín. 15); ou rouba 3% do Sangue dele depois da luta (mín. 30, máx. 150).
- Axé Rosa: área 4×4 quadrados, durante 5s caem 2 códigos por inimigo da área (mín. 10, máx. 24), 8 de dano (12 a partir da Rodada 6) em quem estiver no quadrado. Toca um dos 4 áudios, sorteado.
- Bots soltam o poder sozinhos onde há mais inimigos.
- Na tela de escolha, o som do herói toca só no clique, no máximo 1 vez a cada 20s por herói.

## Posicionamento
- Grade de 8 colunas × 12 linhas por jogador. Cada compra ocupa 1 quadrado e vira o batalhão inteiro no combate.
- Faixa dourada = frente. Arraste um batalhão (ou clique nele e depois no destino) para remanejar em qualquer preparação. A preparação tem 5s a mais.

## Melhorias em relação aos mapas
- Botão "Pronto" para pular a espera (voto -r do Reloaded), "Desfazer" compra.
- Prévia do exército na arena durante a preparação.
- Doação de Sangue para quem está atrás (opcional, como no Reloaded).
- Bot assume o exército de quem cair da partida.
- Fúria após 35s (+8% de dano por segundo, curas pela metade) de luta: impede batalhas eternas (ex.: curandeiros se curando para sempre).
- Velocidade 1x/2x/3x e lutas em paralelo no torneio final (no mapa eram uma por vez).

## Jogar com amigos (online)
O modo online não funciona dentro do Claude (o navegador bloqueia WebRTC ali). Hospede os arquivos:

**itch.io (recomendado, grátis)**
1. Crie conta em itch.io > Dashboard > Create new project.
2. Kind of project: HTML. Envie `torneio-carmesim.zip` (com a pasta assets) e marque "This file will be played in the browser".
3. Viewport 1280x760, marque "Fullscreen button". Visibility: Draft ou Restricted (só quem tem o link).
4. Abra o link, um jogador clica "Criar sala" e passa o código de 4 letras; os outros clicam "Entrar na sala".

**Netlify Drop (mais rápido)**: abra app.netlify.com/drop e arraste a pasta com `index.html`, `core.js`, `sprites.js` e `assets`.

**GitHub Pages**: suba os arquivos (com `sprites.js` e a pasta `assets`) num repositório e ative Pages em Settings > Pages.

Dicas: o jogo roda no navegador do anfitrião, então ele precisa deixar a aba aberta e visível.
Se alguém não conseguir conectar (rede de empresa/faculdade com NAT restrito), vai precisar de um servidor TURN.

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
