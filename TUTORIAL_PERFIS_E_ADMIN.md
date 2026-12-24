# Tutorial: Como ativar o banco, cadastrar seu perfil Admin e editar o site sem código

Este guia mostra passo a passo como ativar o login real, promover a sua conta pessoal para **acesso total (`admin`)**, editar o conteúdo do site sem tocar em código e cadastrar novos perfis (**Aluno**, **Colaborador** e **Admin**).

---

## Passo 1: Preparar as tabelas e regras de segurança no Supabase (uma única vez)

1. Acesse o painel do [Supabase](https://supabase.com/dashboard) e abra o seu projeto.
2. No menu esquerdo, clique em **SQL Editor** e depois em **New query**.
3. Copie todo o conteúdo do arquivo [`supabase/schema.sql`](supabase/schema.sql) deste projeto, cole no editor e clique em **Run**.
4. Aguarde a mensagem de sucesso (`Success. No rows returned`). Esse script cria:
   - As tabelas `profiles`, `site_settings`, `publications`, `career_items`, `courses` e `course_enrollments`.
   - As regras de segurança (**RLS**) para que apenas administradores editem o site.
   - Os buckets de arquivos `publication-previews` (imagem da 1ª página das prévias) e `private-papers` (PDFs protegidos).
   - A função segura `redeem_class_code` para alunos ativarem acesso por código de turma.

> **Dica de teste:** enquanto você estiver configurando, em **Authentication -> Providers -> Email** no Supabase, confira se o login por e-mail/senha está ativo. Se quiser entrar sem precisar confirmar o e-mail imediatamente, pode desativar temporariamente *Confirm email* (e reativar depois para alunos).

### Configurar as URLs de redirecionamento de e-mail (obrigatório para confirmação funcionar)
5. No menu esquerdo do Supabase, vá em **Authentication -> URL Configuration**.
6. Em **Site URL**, informe:
   ```text
   https://site-pessoal-thomas-campello.vercel.app
   ```
7. Em **Redirect URLs**, adicione:
   - `https://site-pessoal-thomas-campello.vercel.app/**`
   - *(opcional, para testes locais)* `http://localhost:3000/**`
8. Clique em **Save**.

---

## Passo 2: Criar a sua conta pessoal e dar acesso total (`admin`)

Por segurança, ninguém consegue virar `admin` sozinho pelo site. Você promove a sua conta em 1 comando no Supabase:

1. Abra o seu site publicado (ou local) na página **Log in** (`/pt/login`).
2. Clique na aba **Criar conta / Aluno**.
3. Cadastre o seu nome, o seu e-mail pessoal e uma senha forte (deixe o campo de código de turma em branco).
   - Se o Supabase pedir confirmação de e-mail, abra a mensagem recebida e confirme antes de seguir.
4. No painel do Supabase, vá em **SQL Editor -> New query** e rode este comando trocando pelo **seu e-mail cadastrado**:

```sql
update public.profiles
set role = 'admin'
where email = 'SEU_EMAIL@EXEMPLO.COM';
```

5. Volte ao site, faça login em `/pt/login` (ou recarregue a página):
   - No topo do menu lateral, em **Perfil:**, vai aparecer **Admin**.
   - Um novo item **Painel Admin** vai aparecer automaticamente no menu lateral.

---

## Passo 3: Importar os dados verificados atuais para o banco

1. Clique em **Painel Admin** (`/pt/admin`).
2. Clique no botão **Importar dados iniciais**.
3. Isso copia automaticamente seu perfil, índices de produtividade (Google Scholar/OpenAlex), as **14 publicações verificadas** e todo o **currículo** para o Supabase. O botão pode ser clicado novamente com segurança: ele apenas atualiza registros existentes sem duplicar.

---

## Passo 4: Como editar o site sem alterar código

Dentro de **Painel Admin** (`/pt/admin`), você tem 4 abas:

- **Perfil & Métricas:** edite e-mail público, disciplina atual (`COE766`), bio em português/inglês e os índices de produtividade (citações, índice h, i10, obras OpenAlex).
- **Publicações:**
  - Cole um **DOI** e clique em **Buscar DOI** para preencher título, autores, revista, volume, páginas e ano automaticamente (via Crossref).
  - Escolha o tipo (**Periódico** ou **Congresso**) e o escopo (**Nacional** ou **Internacional**), que alimentam o dashboard automaticamente.
  - Informe o link do **ResearchGate** e o link oficial/acesso aberto.
  - Envie uma imagem (`PNG`, `JPG` ou `WEBP`) da **1ª página do PDF** para aparecer na janela flutuante de **Prévia** (somente leitura).
- **Currículo:** adicione, edite ou remova itens de **Formação**, **Experiência**, **Liderança** e **Prêmios** (em português e inglês).
- **Usuários & Turmas:** gerencie contas cadastradas e códigos de turma.

> Toda alteração salva no **Painel Admin** atualiza o site automaticamente (sem precisar fazer commit nem redeploy na Vercel).

---

## Passo 5: Como cadastrar novos perfis

### A) Cadastrar Alunos (automático por código de turma)
1. Em **Painel Admin -> Usuários & Turmas**, crie uma nova turma (exemplo: Código `COE766`, Semestre `2026.3`, Título `Modelos de Componentes de Redes Elétricas`, Código de acesso `COE766-2026-3`).
2. Compartilhe esse **código de acesso** com os alunos da turma.
3. O aluno acessa `/pt/login`, escolhe **Criar conta / Aluno**, preenche nome, e-mail, senha e o código da turma.
4. Assim que o aluno confirmar o acesso, o sistema o vincula à turma, muda o perfil dele para **Aluno** e libera o item **Materiais de aula** no menu lateral.
5. Você pode desativar um código antigo a qualquer momento sem remover alunos já matriculados.

### B) Cadastrar Colaboradores (ou outros Admins)
1. Peça para a pessoa criar uma conta comum em `/pt/login` (ela entra inicialmente como `Visitante`).
2. Acesse **Painel Admin -> Usuários & Turmas**.
3. Localize o e-mail dela na lista e troque o perfil para **Colaborador** (ou **Admin**, se quiser dar acesso total).

---

## Passo 6: Conferir variáveis de ambiente na Vercel

Em **Vercel -> seu projeto -> Settings -> Environment Variables**, confirme que estas 3 variáveis existem para **Production** (e faça um **Redeploy** caso altere alguma):

- `NEXT_PUBLIC_SUPABASE_URL` (Project URL do Supabase)
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (chave `sb_publishable_...`)
- `SUPABASE_SECRET_KEY` (chave `sb_secret_...`, usada apenas no servidor)
