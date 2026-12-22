# Site Pessoal — Thomas Moreira Campello

Aplicação web construída em **Next.js (App Router + React + TypeScript)** com suporte a 7 idiomas (`pt`, `en`, `zh`, `hi`, `es`, `ar`, `fr`), aviso trilíngue para traduções geradas por IA, integração automática com a API pública do GitHub e explorador de publicações com prévia e citações (`BibTeX`, `IEEE` e `ABNT`).

## Roteiro em 4 etapas

1. **Etapa 1 (atual):** Base Next.js preservando o layout minimalista e o menu lateral aprovado (sem o texto `"Menu Lateral"`, com bloco de identidade/status e seletor de 7 idiomas), dados acadêmicos verificados, busca/filtros/citações em Publicações e leitura ao vivo do GitHub.
2. **Etapa 2:** Integração com Supabase (Auth + PostgreSQL + Storage privado + RLS), cadastro de alunos por código de turma, página `Materiais de aula`, download protegido de PDFs e deploy na Vercel.
3. **Etapa 3:** Painel `/admin` (cadastro rápido com preenchimento por DOI e tradução assistida), gestão de turmas e dashboard de métricas.
4. **Etapa 4:** Exportação de CV em PDF, sincronização com ORCID, rascunhos para LinkedIn e pacote assistido para o Lattes.

## Comandos locais

```bash
npm install
npm run dev
npm run typecheck
npm run build
npm run start
```

## Idiomas

- Oficiais revisados: `pt` (Português) e `en` (English)
- Traduzidos por IA (com banner trilíngue automático): `zh` (中文), `hi` (हिन्दी), `es` (Español), `ar` (العربية, com `dir="rtl"` no conteúdo principal) e `fr` (Français)

## Observação de autenticação

Na Etapa 1, a página `/[locale]/login` é apenas uma interface preparatória (nenhuma conta é autenticada e nenhum PDF privado está armazenado no servidor).