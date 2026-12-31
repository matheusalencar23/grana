# Grana

Controle financeiro pessoal no terminal, em TypeScript, sem dependências em produção.

## Como rodar

Requer Node.js 26 ou mais novo, que executa TypeScript diretamente.

```bash
git clone git@github.com:matheusalencar23/grana.git
cd grana
node app.ts receita 3500 salário
node app.ts gasto 45,90 mercado
node app.ts extrato
```

Para ver todos os comandos: `node app.ts ajuda`.

## Desenvolvimento

```bash
npm ci
npm run check # formatação, linter, tipos e testes
```
