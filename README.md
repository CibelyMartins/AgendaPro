# AgendaPro API

## 1. Nome e descrição do projeto

**AgendaPro** é uma API REST para o domínio de prestação de serviços, como salões, barbearias, clínicas ou pequenos negócios.

O projeto resolve a necessidade de organizar os serviços oferecidos e os horários de atendimento. A API permite cadastrar categorias, serviços e agendamentos de clientes, mantendo os dados persistidos no Supabase/PostgreSQL.

Além da API, o projeto possui uma interface web simples para demonstrar o uso das operações de cadastro e gerenciamento dos dados.

## 2. Integrantes da equipe

- Cibely Godoy Martins

## 3. Tecnologias utilizadas

- Node.js
- TypeScript
- Express
- Supabase
- PostgreSQL
- Swagger/OpenAPI
- Vitest e Supertest
- HTML5, CSS3 e JavaScript
- Postman
- Git e GitHub

## 4. Entidades e relacionamento

O sistema possui três entidades relacionadas:

```text
Categoria (1) ──< Serviço (1) ──< Agendamento
```

Uma categoria pode possuir vários serviços, mas cada serviço pertence a uma única categoria. Um serviço pode possuir vários agendamentos, mas cada agendamento pertence a um único serviço.

### Categoria (`categories`)

| Atributo | Tipo | Descrição |
| --- | --- | --- |
| `id` | UUID | Identificador único da categoria (PK). |
| `name` | VARCHAR(100) | Nome da categoria. |
| `description` | TEXT | Descrição da categoria. |
| `active` | BOOLEAN | Indica se a categoria está ativa. |

### Serviço (`services`)

| Atributo | Tipo | Descrição |
| --- | --- | --- |
| `id` | UUID | Identificador único do serviço (PK). |
| `category_id` | UUID | Categoria à qual o serviço pertence (FK). |
| `name` | VARCHAR(100) | Nome do serviço. |
| `description` | TEXT | Descrição do serviço. |
| `price` | NUMERIC(10,2) | Preço do serviço. |
| `duration_minutes` | INTEGER | Duração estimada, em minutos. |
| `active` | BOOLEAN | Indica se o serviço está disponível. |

### Agendamento (`appointments`)

| Atributo | Tipo | Descrição |
| --- | --- | --- |
| `id` | UUID | Identificador único do agendamento (PK). |
| `service_id` | UUID | Serviço agendado (FK). |
| `client_name` | VARCHAR(120) | Nome do cliente. |
| `client_phone` | VARCHAR(20) | Telefone do cliente. |
| `scheduled_at` | TIMESTAMPTZ | Data e horário do atendimento. |
| `status` | VARCHAR(20) | Situação: `agendado`, `concluido` ou `cancelado`. |
| `notes` | TEXT | Observações adicionais. |

### Diagrama entidade-relacionamento

![Diagrama entidade-relacionamento do AgendaPro](docs/diagrama-entidade.drawio.png)

## 5. Estrutura do projeto

```text
AgendaPro/
├── database/
│   └── schema.sql                 # tabelas, relacionamentos e restrições
├── docs/
│   ├── AgendaPro.postman_collection.json
│   └── diagrama-entidade.drawio.png
├── public/
│   ├── index.html                 # interface web
│   ├── style.css                  # estilos da interface
│   └── app.js                     # comunicação com a API
├── src/
│   ├── config/                    # conexão Supabase e contrato OpenAPI
│   ├── controllers/               # validações da requisição e respostas HTTP
│   ├── errors/                    # erros de validação do domínio
│   ├── models/                    # entidades encapsuladas e regras próprias
│   ├── repositories/              # consultas e persistência no Supabase
│   ├── routes/                    # definição dos endpoints
│   ├── services/                  # casos de uso, regras de negócio e testes unitários (*.test.ts)
│   ├── tests/                     # testes de integração HTTP e repositories
│   ├── app.ts                     # configuração do Express
│   └── server.ts                  # inicialização do servidor
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
├── tsconfig.build.json            # compilação sem arquivos de teste
├── vitest.config.ts
└── README.md
```

## 6. Configuração e execução

### Pré-requisitos

- Node.js 20 ou superior;
- uma conta e um projeto criados no Supabase;
- Git;
- Postman, recomendado para executar a coleção de testes.

### Instalação

Clone o repositório e instale as dependências:

```bash
git clone https://github.com/CibelyMartins/AgendaPro.git
cd AgendaPro
npm install
```

No Fedora, crie o arquivo `.env` a partir do exemplo:

```bash
cp .env.example .env
```

No Windows, use `copy .env.example .env`. Preencha o `.env` com a URL e a chave do projeto Supabase antes de iniciar a API.

Depois de configurar as variáveis de ambiente e o banco de dados, inicie a aplicação:

```bash
npm run dev
```

Acesse `http://localhost:3000` para utilizar a interface web. As rotas da API continuam disponíveis, por exemplo, em `http://localhost:3000/categories`.

Para gerar a versão compilada em TypeScript:

```bash
npm run build
```

## 7. Variáveis de ambiente

As variáveis obrigatórias estão exemplificadas no arquivo `.env.example`:

```env
PORT=3000
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_SECRET_KEY=sua_chave_do_supabase
```

O arquivo `.env` contém as credenciais reais e está protegido pelo `.gitignore`. Ele não deve ser enviado ao GitHub.

## 8. Banco de dados

O banco de dados utiliza Supabase/PostgreSQL. O script completo para criação das tabelas, chaves estrangeiras e regras de integridade está em [database/schema.sql](database/schema.sql).

No painel do Supabase, abra o **SQL Editor**, cole o conteúdo desse arquivo e execute-o antes de iniciar a API.

O banco aplica as regras de integridade abaixo; as regras de agenda complementares são validadas pela camada de Services:

- `categories.name` é único;
- `services.price` e `services.duration_minutes` devem ser maiores que zero;
- um serviço não pode ser excluído se possuir agendamentos vinculados;
- uma categoria não pode ser excluída se possuir serviços vinculados;
- não podem existir dois agendamentos do mesmo serviço com o mesmo horário exato;
- a API também rejeita sobreposição de horários considerando a duração do serviço e ignora agendamentos cancelados.

## 9. Documentação dos endpoints

### Categorias

| Método | Endpoint | Finalidade | Dados necessários |
| --- | --- | --- | --- |
| GET | `/categories` | Lista todas as categorias. | — |
| GET | `/categories/:id` | Consulta uma categoria pelo UUID. | `id` na rota. |
| POST | `/categories` | Cadastra uma categoria. | `name` obrigatório; `description` e `active` opcionais. |
| PUT | `/categories/:id` | Atualiza uma categoria. | `id` na rota, `name` obrigatório; `description` e `active` opcionais. |
| DELETE | `/categories/:id` | Remove uma categoria. | `id` na rota. |

### Serviços

| Método | Endpoint | Finalidade | Dados necessários |
| --- | --- | --- | --- |
| GET | `/services` | Lista todos os serviços. | — |
| GET | `/services/:id` | Consulta um serviço pelo UUID. | `id` na rota. |
| POST | `/services` | Cadastra um serviço vinculado a uma categoria. | `category_id`, `name`, `price` e `duration_minutes` obrigatórios; `description` e `active` opcionais. |
| PUT | `/services/:id` | Atualiza um serviço. | `id` na rota; `category_id`, `name`, `price` e `duration_minutes` obrigatórios; `description` e `active` opcionais. |
| DELETE | `/services/:id` | Remove um serviço sem agendamentos vinculados. | `id` na rota. |

### Agendamentos

| Método | Endpoint | Finalidade | Dados necessários |
| --- | --- | --- | --- |
| GET | `/appointments` | Lista todos os agendamentos. | — |
| GET | `/appointments/:id` | Consulta um agendamento pelo UUID. | `id` na rota. |
| POST | `/appointments` | Cadastra um agendamento vinculado a um serviço. | `service_id`, `client_name`, `client_phone` e `scheduled_at` obrigatórios; `status` e `notes` opcionais. |
| PUT | `/appointments/:id` | Atualiza um agendamento. | `id` na rota; `service_id`, `client_name`, `client_phone` e `scheduled_at` obrigatórios; `status` e `notes` opcionais. |
| DELETE | `/appointments/:id` | Remove um agendamento. | `id` na rota. |

## 10. Exemplos de requisições

### Criar uma categoria — `POST /categories`

```json
{
  "name": "Cortes de cabelo",
  "description": "Cortes masculinos e femininos",
  "active": true
}
```

### Atualizar uma categoria — `PUT /categories/:id`

```json
{
  "name": "Cortes e cuidados",
  "description": "Cortes e tratamentos capilares",
  "active": true
}
```

### Criar um serviço — `POST /services`

```json
{
  "category_id": "UUID_DA_CATEGORIA",
  "name": "Corte feminino",
  "description": "Corte e finalização",
  "price": 80,
  "duration_minutes": 60,
  "active": true
}
```

### Atualizar um serviço — `PUT /services/:id`

```json
{
  "category_id": "UUID_DA_CATEGORIA",
  "name": "Corte feminino premium",
  "description": "Corte, tratamento e finalização",
  "price": 95,
  "duration_minutes": 75,
  "active": true
}
```

### Criar um agendamento — `POST /appointments`

```json
{
  "service_id": "UUID_DO_SERVICO",
  "client_name": "Maria Silva",
  "client_phone": "11999999999",
  "scheduled_at": "2026-12-05T14:00:00-03:00",
  "status": "agendado",
  "notes": "Cliente prefere atendimento à tarde"
}
```

### Atualizar um agendamento — `PUT /appointments/:id`

```json
{
  "service_id": "UUID_DO_SERVICO",
  "client_name": "Maria Silva",
  "client_phone": "11999999999",
  "scheduled_at": "2026-12-05T14:00:00-03:00",
  "status": "concluido",
  "notes": "Atendimento concluído com sucesso"
}
```

## Testes e respostas HTTP

Os endpoints foram testados no Postman. A coleção está disponível em [docs/AgendaPro.postman_collection.json](docs/AgendaPro.postman_collection.json). Execute-a inteira em ordem: ela cria IDs temporários, cobre os CRUDs, valida erros e conflitos e remove os registros no fim. Antes, deixe a API rodando com `npm run dev`.

## 11. Swagger/OpenAPI

A documentação interativa fica disponível em `http://localhost:3000/api-docs`. O contrato OpenAPI em JSON pode ser consultado em `http://localhost:3000/api-docs.json`. A página Swagger permite visualizar métodos, parâmetros, campos esperados e respostas de cada recurso.

## 12. Testes automatizados e cobertura

Os testes usam Vitest e Supertest. Os testes HTTP percorrem rotas, controllers e services com repositórios simulados. Os testes unitários em `src/models` verificam encapsulamento, validações e métodos de domínio; os testes em `src/services` cobrem regras de preço, categoria ativa, serviço ativo e conflito de horário. `src/tests/repositories.test.ts` usa um cliente Supabase simulado para verificar consultas, mapeamento das entidades e propagação de erros. A suíte automatizada não precisa de credenciais reais nem altera o banco. A coleção Postman oferece um fluxo separado para conferir os endpoints com o Supabase configurado e remove os registros temporários ao final.

```bash
npm test
npm run test:coverage
```

Para rodar somente os testes de regras ou somente os testes HTTP:

```bash
npm test -- src/services
npm test -- src/tests/api.integration.test.ts
```

A integração com um projeto Supabase real é configurada separadamente; os testes automatizados usam dependências simuladas para não modificar dados reais. Na execução atual, a cobertura ficou em **77,71% de instruções, 74,49% de branches, 84,78% de funções e 82,42% de linhas**. Esses valores mudam quando o código ou os testes forem alterados; execute `npm run test:coverage` para gerar o relatório atualizado. O HTML fica em `coverage/index.html` e a configuração falha se algum indicador ficar abaixo de 60%. O comando `npm run build` usa `tsconfig.build.json`, que evita copiar os arquivos de teste para `dist/`.

| Status | Situação |
| --- | --- |
| `200 OK` | Consulta, atualização ou exclusão realizada com sucesso. |
| `201 Created` | Registro criado com sucesso. |
| `400 Bad Request` | Dados obrigatórios ausentes ou inválidos. |
| `404 Not Found` | Recurso não encontrado. |
| `409 Conflict` | Conflito de regra de negócio ou integridade. |
| `500 Internal Server Error` | Erro inesperado no servidor. |
