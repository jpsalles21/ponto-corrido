# Tabelas Antigas — Brasileirão Série A (2006–2025)

Aplicação Next.js + TypeScript + Tailwind CSS (sem backend/banco de dados) para explorar rodada por rodada todas as classificações do Campeonato Brasileiro Série A desde 2006, além de estatísticas cruzadas por clube, extremos por rodada e ranking histórico.

## Estrutura de Dados (`data/`)

Todos os dados vivem em JSONs organizados e prontos para receber novas temporadas e novas divisões (Série B, Série C, etc.):

```
data/
  competitions.json       # Registro de competições/divisões disponíveis
  teams.json              # Cadastro canônico dos clubes (cores, siglas, UF)
  serie-a/
    index.json            # Índice de temporadas da Série A
    2006.json ... 2025.json  # Partidas organizadas por rodada (1 a 38)
```

### Como adicionar uma nova temporada
1. Crie `data/serie-a/2026.json` seguindo o mesmo schema (`year`, `teams`, `zones`, `pointAdjustments`, `rounds`).
2. Atualize `data/serie-a/index.json` e `data/competitions.json`.
3. Importe o novo arquivo em `src/lib/data-loader.ts`.

### Como adicionar uma nova divisão (ex.: Série B)
1. Crie `data/serie-b/` com `index.json` e os arquivos anuais.
2. Cadastre a divisão em `data/competitions.json` e registre em `SEASONS_BY_COMPETITION` no arquivo `src/lib/data-loader.ts`.

## Rodando localmente

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).
