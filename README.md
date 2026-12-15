<div align="center">

<img src=".github/assets/home.png" width="820" alt="Tela inicial do Aconselhamento Bíblico: “O que você está vivendo?” ao lado de Filipenses 4.6-7">

# Aconselhamento Bíblico

**Você conta o que está vivendo e recebe uma orientação com as passagens bíblicas citadas por inteiro, sem versículo inventado.**

![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?logo=nestjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![LangGraph](https://img.shields.io/badge/LangGraph-1.8-1C3C3C?logo=langchain&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17_+_pgvector-4169E1?logo=postgresql&logoColor=white)

[Acessar o app](https://rafaeldeandradesiqueira.com.br/bible/) · [Como funciona](#como-funciona) · [Rodando local](#rodando-local)

</div>

---

Quem atravessa um luto, uma crise no casamento, ansiedade ou uma dúvida de fé muitas vezes não sabe por onde abrir a Bíblia. Um chat de IA genérico ajuda pouco: cita de memória, erra referências e às vezes inventa versículos. Aqui a pessoa escreve com as próprias palavras. A resposta só cita passagens que existem de verdade numa base bíblica controlada, a **Bíblia Livre 2018**, e cada citação é conferida antes de chegar à tela.

O app é gratuito, sem fins comerciais e sem anúncios. A orientação segue a tradição batista, em coerência com a Declaração Doutrinária da Convenção Batista Brasileira, mas o projeto é pessoal e não tem vínculo com a CBB. Ele não substitui o pastor, a igreja nem um profissional de saúde.

## Por que este projeto existe

Este projeto junta duas coisas que caminham comigo: o que aprendi como desenvolvedor (RAG, agentes com LangGraph, NestJS, React) e a minha fé. Quis construir algo que fosse útil para alguém num dia difícil e que tratasse a Palavra com o cuidado que ela merece. Por isso a regra principal do código é que **a IA nunca cita a Bíblia de memória**.

## O que ele faz

- **Uma resposta em cinco partes:** compreensão, orientação bíblica, passagens, aplicação prática e encorajamento. O texto acolhe a pessoa antes de orientar.
- **Passagens inteiras, da base e não da memória:** os versículos vêm do banco, com referência e texto completos. Um validador barra qualquer citação que não tenha sido recuperada.
- **Cuidado com quem está em risco:** sinais de crise (por exemplo, desejo de morrer) são detectados antes de qualquer chamada à IA. Nesses casos, a pessoa recebe na hora o contato do CVV (188) e do SAMU (192).
- **Relatos guardados em sigilo:** as mensagens ficam criptografadas no banco (AES-256-GCM). O painel do administrador mostra uso e limites, mas não o conteúdo das conversas.
- **Histórico e acompanhamento:** cada conversa aceita até três mensagens, e a resposta seguinte leva em conta o que já foi dito.
- **Gratuito de forma sustentável:** limite diário de conversas por pessoa, teto mensal de tokens e um modelo de IA configurável por usuário no painel admin.

## Como funciona

A Bíblia inteira (66 livros, 1.189 capítulos, 31.100 versículos) foi dividida em **3.642 passagens**. Cada passagem tem título, resumo, temas, relevância para aconselhamento e uma nota interpretativa. Cada uma também ganhou um embedding (`text-embedding-3-small`, 1.536 dimensões) guardado no pgvector.

Cada relato passa por um grafo do LangGraph:

```mermaid
flowchart LR
    A[Relato] --> B[Triagem<br/>crise e escopo]
    B --> C[Entender<br/>temas e necessidade]
    C --> D[Recuperar<br/>pgvector + temas]
    D --> E[Gerar<br/>resposta em 5 partes]
    E --> F[Validar<br/>citações e formato]
    F --> G[Resposta]
```

A busca pega 40 candidatas por similaridade e mantém só as de relevância alta ou média. Depois aplica um bônus por tema em comum, limita a 3 passagens por livro e entrega as 8 melhores. Em 12 casos de avaliação (ansiedade, luto, culpa, esgotamento e outros), a variante usada no app acerta **100% no top 8, com MRR de 0,63**. O mesmo relato, buscado sem reescrita, acerta 58%.

## Rodando local

Requer Node 24+, Docker e uma chave do [OpenRouter](https://openrouter.ai/). O `pnpm` roda via Corepack.

```bash
git clone https://github.com/RafaelAndradeSiqueira/Aconselhamento-Biblico.git && cd Aconselhamento-Biblico
cp .env.example .env    # preencha as chaves; todas são obrigatórias
corepack pnpm install && docker compose up -d && corepack pnpm db:migrate
```

Depois, em dois terminais:

```bash
corepack pnpm dev:api   # http://localhost:3000
corepack pnpm dev:web   # http://localhost:5173
```

Para virar administrador, crie uma conta e rode `corepack pnpm users:promote -- seu@email.com`.

<details>
<summary>Montando a base bíblica</summary>

Os dados bíblicos ficam fora do repositório (pasta `data/`). Para montar a base do zero:

1. Baixe o USFM da [Bíblia Livre 2018 no eBible](https://ebible.org/find/details.php?id=porbr2018) para `data/raw/porbr2018-usfm/`.
2. Rode `corepack pnpm bible:parse` para gerar os versículos limpos.
3. Enriqueça os capítulos (as passagens com resumo, temas e relevância) e confira com `corepack pnpm bible:validate`.
4. Importe e gere os embeddings com `corepack pnpm bible:import` e `corepack pnpm bible:embed`.
5. Meça a busca com `corepack pnpm bible:eval`.

</details>

## Testes

```bash
corepack pnpm test        # 56 testes (Vitest)
corepack pnpm typecheck
corepack pnpm lint
```

Os testes cobrem o parser USFM, a validação do enriquecimento, o ranking da busca, o grafo de aconselhamento com o modelo simulado e a segurança das contas.

## Stack

| Camada     | Tecnologias                                                                          |
| ---------- | ------------------------------------------------------------------------------------ |
| **API**    | NestJS 12 (módulos, DTOs, services, controllers) · TypeORM · zod                     |
| **IA**     | LangGraph · LangChain · OpenRouter (modelo configurável) · saída estruturada com zod |
| **Busca**  | PostgreSQL 17 + pgvector · embeddings `text-embedding-3-small`                       |
| **Web**    | React 19 · React Router · TanStack Query · Vite                                      |
| **E-mail** | Nodemailer via SMTP (confirmação de conta e redefinição de senha)                    |
| **Deploy** | Docker Compose · nginx · Caddy. Veja [deploy/README.md](deploy/README.md)            |

## Estrutura

```text
apps/
  api/src/
    ai/                   cliente OpenRouter, embeddings e prompts
    modules/counseling/   grafo LangGraph: nós, validação de citações e protocolo de crise
    modules/bible/        busca semântica, catálogo de livros e parser USFM
    modules/…             auth, conversations, usage, admin, mail
  web/src/                páginas, componentes e cliente da API
deploy/                   Dockerfile, nginx e compose de produção
```

## Créditos

O texto bíblico é da **Bíblia Livre**, Copyright © Diego Santos, Mario Sérgio e Marco Teles (2018), sob a licença [Creative Commons Atribuição 3.0 Brasil](https://creativecommons.org/licenses/by/3.0/br/).

## Autor

**Rafael de Andrade Siqueira** · [GitHub](https://github.com/RafaelAndradeSiqueira) · [Site](https://rafaeldeandradesiqueira.com.br/)

> “Tua palavra é lâmpada para os meus pés e luz para o meu caminho.” Salmos 119.105 (Bíblia Livre)
