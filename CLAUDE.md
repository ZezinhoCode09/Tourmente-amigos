# Torneio Carmesim

Jogo estático (HTML + JS puro, sem build e sem dependências para instalar). Arquivos, regras do jogo e histórico de versões: `LEIA-ME.md`.

## Branches

- **`develop`**: implementações ainda em desenvolvimento. Todo trabalho começa e é enviado aqui (direto ou por uma branch criada a partir dela).
- **`main`**: versão pública. Todo push na `main` publica o jogo para os jogadores em https://zezinhocode09.github.io/Tourmente-amigos/

Regras para o Claude:

1. Antes de editar, confira a branch com `git branch --show-current`. Se for `main`, rode `git fetch origin` e mude para a `develop` atualizada.
2. Nunca faça commit direto na `main`.
3. Só faça merge ou push na `main` quando a pessoa pedir explicitamente para publicar. "Terminei" ou "pode subir" não basta: na dúvida, envie para a `develop` e pergunte.
4. Para publicar: com os testes passando na `develop`, faça o merge de `develop` em `main` e dê push na `main`.

## Testes

`node ferramentas/testes.js` testa as regras de `core.js` e `node ferramentas/testes-sala.js` testa a sala, a prontidão e a troca de líder. Rode os dois antes de cada push. O deploy roda os mesmos testes e não publica se algum falhar.

## Deploy

`.github/workflows/deploy.yml` publica no GitHub Pages somente em push na `main`. O site leva apenas `index.html`, `core.js`, `sprites.js`, `opcoes.js`, `rede.js` e `assets/`. Se o jogo passar a usar um arquivo fora dessa lista, inclua-o no passo "Montar o site".
