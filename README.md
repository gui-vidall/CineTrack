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
- Gerenciamento de filmes, diretores e gêneros.
- Controle de acesso às funcionalidades administrativas.

## Tecnologias utilizadas

| Camada            | Tecnologias                                     |
| ----------------- | ----------------------------------------------- |
| Frontend          | React, JavaScript, Vite                         |
| Estilização       | CSS                                             |
| Backend           | Node.js, Express                                |
| Banco de dados    | PostgreSQL                                      |
| Acesso ao banco   | node-postgres (pg)                              |
| Autenticação      | JWT                                             |
| Segurança         | Helmet, validação de dados e controle de acesso |
| E-mail            | Resend                                          |
| Versionamento     | Git e GitHub                                    |
| Hospedagem        | Render                                          |
| Banco em produção | Supabase                                        |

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
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── routes/
│   │   ├── services/
│   │   └── ...
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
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

### 2. Configurar o backend

```bash
cd backend
npm install
```

Crie um arquivo `.env` com base no `.env.example` e configure as credenciais do banco de dados, autenticação e serviço de e-mail.

Para uma conexão PostgreSQL local, utilize `DB_SSL=false`.

Depois, execute o backend:

```bash
npm run dev
```

### 3. Configurar o frontend

Em outro terminal:

```bash
cd frontend
npm install
```

Crie o arquivo `.env.development` com a URL da API local:

```env
VITE_API_URL=http://localhost:3000/api
```

Execute a aplicação:

```bash
npm run dev
```

O Vite disponibilizará o endereço local da aplicação no terminal, normalmente `http://localhost:5173`.

## Variáveis de ambiente

As variáveis necessárias estão documentadas nos arquivos `.env.example` de cada aplicação.

**Frontend:**

- `VITE_API_URL`: endereço-base da API.

**Backend:**

- `NODE_ENV`: ambiente de execução.
- `PORT`: porta do servidor, definida automaticamente pela hospedagem quando aplicável.
- `FRONTEND_URL`: origem autorizada para requisições CORS.
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` e `DB_PASSWORD`: configuração de conexão com PostgreSQL.
- `DB_SSL` e `DB_SSL_CA`: configuração de conexão SSL.
- `JWT_SECRET`: chave secreta para assinatura dos tokens.
- `JWT_EXPIRES_IN`: tempo de validade dos tokens.
- `RESEND_API_KEY`: chave de acesso ao serviço de envio de e-mails.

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

## Publicação

A aplicação está hospedada no Render, com frontend e backend publicados como serviços independentes.

O banco de dados PostgreSQL de produção utiliza o Supabase.

## Autor

Desenvolvido por **Guilherme Vidal** como Projeto Integrador Transdisciplinar em Engenharia de Software (PIT II).
