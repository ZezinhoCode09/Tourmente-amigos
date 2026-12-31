# Testes de equilíbrio

Partidas só de bots com as regras reais do `core.js`. Os resultados vão para a pasta `out/`, criada onde o comando roda.

1. `node partidas.js 0 4 0 300` (e o mesmo com 1, 2 e 3 no lugar do primeiro 0, ao mesmo tempo): 300 partidas, 25 por combinação de herói e facção. Leva cerca de 20 minutos.
2. `node comparar.js 0 4 ordem 250` (idem): repete lutas trocando só uma coisa. Tipos: ordem, heroi, forma, merc, upg, mod, tropa.
3. `node resumo.js`: mostra todas as estatísticas.
