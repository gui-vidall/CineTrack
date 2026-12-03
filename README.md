# CineTrack

**Uma plataforma para explorar filmes, registrar avaliações e organizar sua experiência cinematográfica.**

O CineTrack é uma aplicação web desenvolvida como Projeto Integrador Transdisciplinar em Engenharia de Software (PIT II). A plataforma permite que usuários descubram filmes, avaliem produções cinematográficas, criem listas personalizadas e acompanhem seu histórico de filmes assistidos.

## Acesso à aplicação

- **Aplicação:** https://cinetrack-frontend-6ysj.onrender.com
- **API:** https://cinetrack-api-sb3k.onrender.com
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
- Exigência mínima de cinco avaliações para um filme participar do ranking.

**Regra de negócio:** as avaliações enviadas pelos usuários da plataforma são a única fonte oficial para o cálculo das médias e da classificação dos filmes.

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

| Camada            | Tecnologias                                             |
| ----------------- | ------------------------------------------------------- |
| Frontend          | React, JavaScript, Vite                                 |
| Estilização       | CSS                                                     |
| Backend           | Node.js, Express                                        |
| Banco de dados    | PostgreSQL                                              |
| Acesso ao banco   | node-postgres (pg)                                      |
| Autenticação      | JWT                                                     |
| Segurança         | Helmet, bcrypt, validação de dados e controle de acesso |
| E-mail            | Resend                                                  |
| Versionamento     | Git e GitHub                                            |
| Hospedagem        | Render                                                  |
| Banco em produção | Supabase                                                |

## Arquitetura

O projeto utiliza uma arquitetura cliente-servidor, organizada em duas aplicações independentes:

- **Frontend:** interface desenvolvida em React, responsável pela interação com os usuários.
- **Backend:** API REST desenvolvida com Node.js e Express, responsável pelas regras de negócio, autenticação e comunicação com o banco de dados.
- **Banco de dados:** PostgreSQL, responsável pelo armazenamento persistente das informações.

O frontend consome a API por meio de requisições HTTP, enquanto o backend realiza as operações no banco de dados.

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
│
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
│
└── README.md
```

## Como executar localmente

### Pré-requisitos

- Node.js
- npm
- PostgreSQL
- Git

### 1. Clonar o repositório

```bash
git clone https://github.com/gui-vidall/CineTrack.git
cd CineTrack
```

### 2. Criar o banco de dados

Com o PostgreSQL instalado e em execução, crie um banco de dados local chamado `cinetrack`.

No terminal, execute:

```bash
psql -U postgres -h localhost -p 5432 -d postgres -c "CREATE DATABASE cinetrack;"
```

**Observação:** substitua a porta `5432` pela porta configurada na sua instalação do PostgreSQL, caso seja diferente.

### 3. Importar a estrutura do banco

O arquivo `backend/database/schema.sql` contém a estrutura do banco de dados do CineTrack, incluindo tabelas, relacionamentos, índices, funções e triggers.

Como o arquivo de exportação recria o schema `public`, remova o schema criado automaticamente no banco recém-criado antes da importação:

```bash
psql -U postgres -h localhost -p 5432 -d cinetrack -c "DROP SCHEMA public CASCADE;"
```

Em seguida, importe a estrutura:

```bash
psql -v ON_ERROR_STOP=1 -U postgres -h localhost -p 5432 -d cinetrack -f backend/database/schema.sql
```

**Importante:** o comando de remoção do schema deve ser executado somente no banco recém-criado para o CineTrack. Ele apaga os objetos existentes nesse schema.

O arquivo `schema.sql` contém apenas a estrutura do banco de dados, sem registros iniciais. Portanto, o banco começa vazio, sem usuários, filmes, gêneros ou diretores.

### 4. Configurar o backend

Acesse a pasta do backend:

```bash
cd backend
npm ci
```

Crie um arquivo `.env` com base no `.env.example` e configure as variáveis necessárias.

Exemplo de configuração para PostgreSQL local:

```env
NODE_ENV=development
PORT=3000
FRONTEND_URL=http://localhost:5173

DB_HOST=localhost
DB_PORT=5432
DB_NAME=cinetrack
DB_USER=postgres
DB_PASSWORD=sua_senha
DB_SSL=false

JWT_SECRET=sua_chave_secreta
JWT_EXPIRES_IN=1d

RESEND_API_KEY=sua_chave_do_resend
```

Configure uma chave JWT segura e uma chave válida do Resend. A variável `RESEND_API_KEY` é obrigatória para inicializar a configuração do serviço de e-mail.

Para utilizar o serviço de recuperação de senha, é necessário ter o Resend configurado corretamente.

A variável `DB_SSL_CA` é utilizada quando a conexão SSL está habilitada e deve apontar para o certificado CA correspondente.

Após configurar o ambiente, execute:

```bash
npm run dev
```

O backend será iniciado, por padrão, na porta `3000`.

A API disponibiliza uma rota para verificar seu funcionamento e a conexão com o banco:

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

O Vite disponibilizará o endereço local da aplicação no terminal, normalmente:

```text
http://localhost:5173
```

### 6. Configuração inicial da aplicação

Após configurar o banco de dados e iniciar o backend e o frontend:

1. Acesse a aplicação localmente.
2. Crie uma conta pela tela de cadastro. Por padrão, todos os novos usuários recebem o perfil `USER`.
3. Para conceder privilégios administrativos, conecte-se ao banco de dados e execute o comando abaixo, substituindo o endereço pelo e-mail da conta cadastrada:

```sql
UPDATE usuarios
SET perfil = 'ADMIN'
WHERE lower(btrim(email)) = lower(btrim('seu-email@exemplo.com'))
RETURNING id, nome, email, perfil;
```

4. Confirme que o resultado apresenta o perfil `ADMIN`.
5. Encerre a sessão e entre novamente com a conta promovida.
6. Acesse o painel administrativo para cadastrar os diretores e gêneros necessários.
7. Após cadastrar os diretores, cadastre os filmes e associe os gêneros desejados.

**Observações:**

- O cadastro público cria exclusivamente usuários com perfil `USER`.
- A concessão de privilégios administrativos deve ser realizada diretamente no banco de dados por alguém com acesso administrativo.
- O cadastro de filmes exige um diretor previamente registrado.
- A associação de gêneros aos filmes é opcional.
- Os dados do catálogo devem ser cadastrados pelo painel administrativo.

## Variáveis de ambiente

As variáveis necessárias estão documentadas nos arquivos `.env.example` de cada aplicação.

### Frontend

| Variável       | Descrição                                     |
| -------------- | --------------------------------------------- |
| `VITE_API_URL` | Endereço-base da API consumida pelo frontend. |

### Backend

| Variável         | Descrição                                           |
| ---------------- | --------------------------------------------------- |
| `NODE_ENV`       | Ambiente de execução da aplicação.                  |
| `PORT`           | Porta do servidor. Por padrão, utiliza `3000`.      |
| `FRONTEND_URL`   | Origem autorizada para requisições CORS.            |
| `DB_HOST`        | Endereço do servidor PostgreSQL.                    |
| `DB_PORT`        | Porta do servidor PostgreSQL.                       |
| `DB_NAME`        | Nome do banco de dados.                             |
| `DB_USER`        | Usuário do banco de dados.                          |
| `DB_PASSWORD`    | Senha do banco de dados.                            |
| `DB_SSL`         | Habilita ou desabilita a conexão SSL.               |
| `DB_SSL_CA`      | Caminho do certificado CA utilizado na conexão SSL. |
| `JWT_SECRET`     | Chave secreta para assinatura dos tokens JWT.       |
| `JWT_EXPIRES_IN` | Tempo de validade dos tokens.                       |
| `RESEND_API_KEY` | Chave de acesso ao serviço de envio de e-mails.     |

**Importante:** nunca compartilhe ou versione arquivos `.env`, senhas, chaves privadas ou credenciais de serviços externos.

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

## Testes e qualidade de código

O projeto possui testes automatizados no backend e ferramentas de análise estática e compilação no frontend.

### Backend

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

Os testes de integração utilizam as configurações definidas no arquivo `.env.test`.

### Frontend

Acesse a pasta `frontend`:

```bash
cd frontend
```

Execute o ESLint para verificar possíveis problemas no código:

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

Esse comando verifica vulnerabilidades conhecidas nas dependências instaladas.

## Publicação

A aplicação está hospedada no Render, com frontend e backend publicados como serviços independentes.

O banco de dados PostgreSQL de produção utiliza o Supabase.

### Serviços publicados

- **Frontend:** https://cinetrack-frontend-6ysj.onrender.com
- **Backend:** https://cinetrack-api-sb3k.onrender.com
- **Verificação da API:** https://cinetrack-api-sb3k.onrender.com/health

## Autor

Desenvolvido por **Guilherme Vidal** como Projeto Integrador Transdisciplinar em Engenharia de Software (PIT II).
