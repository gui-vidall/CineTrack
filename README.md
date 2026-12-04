# CineTrack

**Uma plataforma para explorar filmes, registrar avaliações e organizar
sua experiência cinematográfica.**

O CineTrack é uma aplicação web desenvolvida como Projeto Integrador
Transdisciplinar em Engenharia de Software (PIT II). A plataforma
permite que usuários descubram filmes, avaliem produções
cinematográficas, criem listas personalizadas e acompanhem seu histórico
de filmes assistidos.

## Acesso à aplicação

- **Aplicação:** https://cinetrack-frontend-6ysj.onrender.com
- **API:** https://cinetrack-api-sb3k.onrender.com
- **Verificação da API:**
  https://cinetrack-api-sb3k.onrender.com/health
- **Repositório:** https://github.com/gui-vidall/CineTrack

## Funcionalidades

### Usuários

- Cadastro e autenticação de usuários.
- Recuperação e redefinição de senha por e-mail.
- Edição de perfil e avatar.
- Persistência de sessão.

### Catálogo de filmes

- Consulta ao catálogo de filmes.
- Visualização de detalhes, sinopse, gênero, diretor e pôster.
- Filtragem de filmes por gênero.

### Avaliações e classificação

- Registro de avaliações dos usuários.
- Exibição da média das avaliações.
- Classificação dos filmes mais bem avaliados.
- Exigência mínima de cinco avaliações para um filme participar do
  ranking.

**Regra de negócio:** as avaliações enviadas pelos usuários da
plataforma são a única fonte oficial para o cálculo das médias e da
classificação dos filmes.

### Organização pessoal

- Criação e gerenciamento de listas personalizadas.
- Adição e remoção de filmes das listas.
- Gerenciamento de filmes favoritos.
- Registro do histórico de filmes assistidos.

### Administração

- Painel administrativo.
- Cadastro e gerenciamento de filmes.
- Cadastro de diretores.
- Cadastro e gerenciamento de gêneros.
- Controle de acesso às funcionalidades administrativas.

## Tecnologias utilizadas

Camada Tecnologias

---

Frontend React, JavaScript, Vite
Estilização CSS
Backend Node.js, Express
Banco de dados PostgreSQL
Administração do banco durante o desenvolvimento pgAdmin 4
Banco de dados em produção Supabase (PostgreSQL)
Acesso ao banco node-postgres (`pg`)
Autenticação JWT
Segurança Helmet, bcrypt, validação de dados e controle de acesso
E-mail Resend
Versionamento Git e GitHub
Hospedagem do frontend e backend Render

## Arquitetura

O projeto utiliza uma arquitetura cliente-servidor, organizada em duas
aplicações independentes:

- **Frontend:** interface desenvolvida em React, responsável pela
  interação com os usuários.
- **Backend:** API REST desenvolvida com Node.js e Express,
  responsável pelas regras de negócio, autenticação e comunicação com
  o banco de dados.
- **Banco de dados:** PostgreSQL, responsável pelo armazenamento
  persistente das informações.

O frontend consome a API por meio de requisições HTTP, enquanto o
backend realiza as operações no banco de dados.

Durante o desenvolvimento, o banco PostgreSQL foi criado e administrado
localmente por meio do pgAdmin 4. Posteriormente, a estrutura e os dados
necessários à aplicação foram disponibilizados no Supabase, que hospeda
o PostgreSQL utilizado em produção. O Render hospeda os serviços de
frontend e backend.

## Estrutura do projeto

```text
CineTrack/
├── backend/
│   ├── certificates/
│   ├── database/
│   │   └── schema.sql
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── routes/
│   │   └── services/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   ├── layout/
│   │   │   ├── sections/
│   │   │   └── ui/
│   │   ├── contexts/
│   │   ├── data/
│   │   ├── pages/
│   │   ├── services/
│   │   └── styles/
│   │       └── components/
│   ├── .env.example
│   └── package.json
└── README.md
```

## Como executar localmente

### Pré-requisitos

- Node.js
- npm
- PostgreSQL
- pgAdmin 4 (opcional, para administrar o banco por interface gráfica)
- Git

### 1. Clonar o repositório

```bash
git clone https://github.com/gui-vidall/CineTrack.git
cd CineTrack
```

### 2. Criar o banco de dados

Com o PostgreSQL instalado e em execução, crie um banco de dados local
chamado `cinetrack`.

É possível criar o banco pelo pgAdmin 4 ou pelo terminal:

```bash
psql -U postgres -h localhost -p 5432 -d postgres -c "CREATE DATABASE cinetrack;"
```

Substitua a porta `5432` pela porta configurada na sua instalação do
PostgreSQL, caso seja diferente.

### 3. Importar a estrutura do banco

O arquivo `backend/database/schema.sql` contém a estrutura do banco de
dados do CineTrack, incluindo tabelas, relacionamentos, índices, funções
e triggers.

O banco original foi desenvolvido e administrado pelo pgAdmin 4. O
arquivo `schema.sql` foi consolidado posteriormente para documentar e
permitir a reprodução da estrutura em uma nova instalação PostgreSQL.

O arquivo é uma exportação estrutural do PostgreSQL e deve ser importado
com o cliente `psql`. Execute o comando abaixo apontando para o banco
local recém-criado:

```bash
psql -v ON_ERROR_STOP=1 -U postgres -h localhost -p 5432 -d cinetrack -f backend/database/schema.sql
```

O arquivo contém apenas a estrutura do banco, sem registros iniciais.
Portanto, uma instalação nova começa sem usuários, filmes, gêneros ou
diretores.

**Atenção:** execute a importação em um banco vazio criado para essa
instalação. Não execute comandos de limpeza de schema nem importe esse
arquivo diretamente sobre o banco de produção ou sobre um banco que
contenha dados que devam ser preservados.

### 4. Configurar o backend

Acesse a pasta do backend:

```bash
cd backend
npm ci
```

Crie um arquivo `.env` com base no `.env.example` e configure as
variáveis necessárias.

Exemplo para PostgreSQL local:

```env
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=cinetrack
DB_USER=postgres
DB_PASSWORD=sua_senha

DB_SSL=false
DB_SSL_CA=

JWT_SECRET=sua_chave_secreta
JWT_EXPIRES_IN=1d

FRONTEND_URL=http://localhost:5173

RESEND_API_KEY=sua_chave_do_resend
```

Configure uma chave JWT forte e uma chave válida do Resend. A
configuração do serviço de e-mail é necessária para utilizar a
recuperação de senha.

A variável `DB_SSL` controla o uso de SSL na conexão PostgreSQL. Quando
SSL estiver habilitado e a configuração exigir um certificado CA,
`DB_SSL_CA` deve apontar para o arquivo correspondente.

Após configurar o ambiente, execute:

```bash
npm run dev
```

O backend será iniciado, por padrão, na porta `3000`.

A API disponibiliza uma rota para verificar seu funcionamento:

```text
http://localhost:3000/health
```

### 5. Configurar o frontend

Em outro terminal, acesse a pasta do frontend:

```bash
cd frontend
npm ci
```

Crie o arquivo `.env.development` com a URL da API local:

```env
VITE_API_URL=http://localhost:3000/api
```

Execute a aplicação:

```bash
npm run dev
```

O Vite disponibilizará o endereço local da aplicação no terminal,
normalmente:

```text
http://localhost:5173
```

### 6. Configuração inicial da aplicação

Após configurar o banco de dados e iniciar o backend e o frontend:

1.  Acesse a aplicação localmente.
2.  Crie uma conta pela tela de cadastro. Por padrão, novos usuários
    recebem o perfil `USER`.
3.  Para conceder privilégios administrativos, conecte-se ao banco de
    dados e execute o comando abaixo, substituindo o endereço pelo
    e-mail da conta cadastrada:

```sql
UPDATE usuarios
SET perfil = 'ADMIN'
WHERE lower(btrim(email)) = lower(btrim('seu-email@exemplo.com'))
RETURNING id, nome, email, perfil;
```

4.  Confirme que o resultado apresenta o perfil `ADMIN`.
5.  Encerre a sessão e entre novamente com a conta promovida.
6.  Acesse o painel administrativo para cadastrar os diretores e gêneros
    necessários.
7.  Após cadastrar os diretores, cadastre os filmes e associe os gêneros
    desejados.

**Observações:**

- O cadastro público cria exclusivamente usuários com perfil `USER`.
- A concessão de privilégios administrativos deve ser realizada
  diretamente no banco de dados por alguém com acesso administrativo.
- O cadastro de filmes exige um diretor previamente registrado.
- A associação de gêneros aos filmes é opcional.
- Os dados do catálogo devem ser cadastrados pelo painel
  administrativo.

## Variáveis de ambiente

Os arquivos `.env.example` documentam as variáveis necessárias. Crie
arquivos locais `.env` a partir desses exemplos e nunca coloque
credenciais reais no repositório.

### Frontend

Variável Descrição

---

`VITE_API_URL` Endereço-base da API consumida pelo frontend.

### Backend

---

Variável Descrição

---

`PORT` Porta do servidor. Por padrão,
utiliza `3000`.

`NODE_ENV` Ambiente de execução da aplicação.

`FRONTEND_URL` Origem autorizada para requisições
CORS.

`DB_HOST` Endereço do servidor PostgreSQL.

`DB_PORT` Porta do servidor PostgreSQL.

`DB_NAME` Nome do banco de dados.

`DB_USER` Usuário do banco de dados.

`DB_PASSWORD` Senha do banco de dados.

`DB_SSL` Habilita ou desabilita a conexão
SSL.

`DB_SSL_CA` Caminho do certificado CA utilizado
na conexão SSL, quando necessário.

`JWT_SECRET` Chave secreta para assinatura dos
tokens JWT.

`JWT_EXPIRES_IN` Tempo de validade dos tokens.

`RESEND_API_KEY` Chave de acesso ao serviço de envio
de e-mails.

---

No ambiente de produção, as variáveis são configuradas nos painéis dos
serviços de hospedagem. Não reutilize credenciais de produção em
ambientes locais ou de teste.

## Banco de dados: manutenção, backup e migrações

### Estrutura do banco

O banco de dados utiliza PostgreSQL. Sua estrutura foi desenvolvida e
administrada durante o projeto pelo pgAdmin 4. Posteriormente, o
PostgreSQL foi hospedado no Supabase para utilização em produção.

O arquivo `backend/database/schema.sql` reúne a estrutura do banco para
referência e reprodução em uma nova instalação. Ele contém a definição
dos objetos do banco, mas não os dados cadastrados na aplicação.

O painel de migrations do Supabase CLI não foi utilizado como mecanismo
de versionamento durante o desenvolvimento original. Assim, não há um
histórico retroativo de migrations registrado nesse painel.

Para futuras alterações estruturais, recomenda-se criar arquivos SQL
incrementais, identificados em ordem e com descrição da alteração,
armazenando-os no repositório. Cada alteração deve ser testada em
ambiente separado antes de ser aplicada à produção.

Exemplo de organização futura:

```text
backend/
└── database/
    ├── schema.sql
    └── migrations/
        ├── 001-descricao-da-alteracao.sql
        └── 002-descricao-da-alteracao.sql
```

Os nomes acima são exemplos de convenção para futuras alterações; não
representam migrations históricas já executadas.

### Backup manual

O plano gratuito do Supabase utilizado pelo projeto não inclui backups
automáticos programados do projeto. Por isso, mantenha uma rotina de
exportação manual dos dados importantes.

Com o PostgreSQL Client Tools instalado e acesso autorizado ao banco, um
backup em formato custom pode ser criado com:

```bash
pg_dump -h HOST -p 5432 -U USUARIO -d NOME_DO_BANCO -F c -f cinetrack-backup.dump
```

Substitua `HOST`, `USUARIO` e `NOME_DO_BANCO` pelos dados de conexão
apropriados. O comando solicitará a senha, quando necessário.

Para restaurar em um banco de destino vazio:

```bash
createdb -h localhost -p 5432 -U postgres cinetrack_restore
pg_restore -h localhost -p 5432 -U postgres -d cinetrack_restore --no-owner --no-privileges cinetrack-backup.dump
```

Faça a restauração primeiro em um banco separado e verifique a
integridade dos dados antes de considerar qualquer recuperação
concluída.

**Cuidados com backups:**

- Armazene os arquivos em local privado e com acesso restrito.
- Backups podem conter dados pessoais e informações de usuários; não
  os publique no GitHub.
- Não inclua senhas de conexão ou outros segredos nos comandos salvos
  em arquivos versionados.
- Teste periodicamente a restauração em ambiente separado.
- Faça um backup antes de alterações importantes no esquema ou nos
  dados.

## Testes e validação

O projeto passou por etapas de validação funcional e técnica, incluindo:

- Testes de autenticação e autorização.
- Testes de isolamento de dados entre usuários.
- Validação das regras de negócio do ranking.
- Testes de gerenciamento de listas, favoritos e histórico.
- Testes de recuperação de senha.
- Verificação de permissões administrativas.
- Testes de integração entre frontend, API e banco de dados.
- Validação das funcionalidades no ambiente publicado.

### Testes automatizados do backend

Acesse a pasta `backend`:

```bash
cd backend
```

Execute os testes em modo interativo:

```bash
npm test
```

Para executar todos os testes uma única vez:

```bash
npm run test:run
```

Para executar os testes de integração:

```bash
npm run test:integration
```

Os testes de integração utilizam as configurações definidas no arquivo
`.env.test`.

### Verificações do frontend

Acesse a pasta `frontend`:

```bash
cd frontend
```

Execute o ESLint:

```bash
npm run lint
```

Gere a versão otimizada para produção:

```bash
npm run build
```

Para visualizar localmente a versão compilada:

```bash
npm run preview
```

### Auditoria de dependências

Em cada pasta (`backend` e `frontend`), execute:

```bash
npm audit
```

Esse comando verifica vulnerabilidades conhecidas nas dependências
instaladas.

## Publicação

A aplicação está hospedada no Render, com frontend e backend publicados
como serviços independentes.

O banco de dados PostgreSQL de produção utiliza o Supabase.

### Serviços publicados

- **Frontend:** https://cinetrack-frontend-6ysj.onrender.com
- **Backend:** https://cinetrack-api-sb3k.onrender.com
- **Verificação da API:**
  https://cinetrack-api-sb3k.onrender.com/health

### Configuração de produção

As variáveis de ambiente são configuradas nos painéis do Render. O
frontend utiliza `VITE_API_URL` para apontar para a API publicada. O
backend utiliza as variáveis de conexão PostgreSQL, autenticação, CORS e
envio de e-mails.

Não inclua valores de variáveis de ambiente, tokens, senhas,
certificados privados ou chaves de API nesta documentação.

## Autor

Desenvolvido por **Guilherme Vidal** como Projeto Integrador
Transdisciplinar em Engenharia de Software (PIT II).
