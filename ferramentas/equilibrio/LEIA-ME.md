# Testes de equilíbrio

Partidas só de bots com as regras reais do `core.js`. Os resultados vão para a pasta `out/`, criada onde o comando roda.

1. `node partidas.js 0 4 0 300` (e o mesmo com 1, 2 e 3 no lugar do primeiro 0, ao mesmo tempo): 300 partidas, 20 por combinação de herói e facção (são 15). Leva cerca de 20 minutos.
2. `node comparar.js 0 4 ordem 250` (idem): repete lutas trocando só uma coisa. Tipos: ordem, heroi, forma, merc, upg, mod, tropa.
3. `node resumo.js`: mostra todas as estatísticas.
4. `node rapido.js 90 5000 4`: 90 partidas completas, sem medidores, em 4 processos (cerca de 6 minutos). Mostra vitórias por facção, rodada, confronto, final e títulos.
5. `node laboratorio.js 30 - F "c('cach').cost=700"`: só as finais, com um número trocado para testar, em menos de 1 minuto. Serve para comparar ajustes; a palavra final é do `rapido.js`.
