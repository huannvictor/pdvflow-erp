# PDVFlow-ERP

Sistema **Mini-ERP & Frente de Caixa (PDV)** com emissão simulada de **Cupom Fiscal (DANFE NFC-e)** e exportação de **XML no padrão SEFAZ (modelo 65)**, desenvolvido para demonstrar na prática arquitetura full stack, integridade transacional em banco de dados relacional e regras fiscais do varejo brasileiro.

---

## O Problema de Negócio

Sistemas comerciais de varejo exigem rigor em três frentes críticas:

1. **Integridade de Estoque (ACID):** Uma venda com múltiplos itens nunca pode dar baixa parcial no estoque se um dos produtos estiver indisponível ou se houver falha na gravação do cupom.
2. **Conformidade Fiscal:** Produtos precisam carregar parametrização tributária (`NCM`, `CFOP`, `CSOSN`, alíquota de `ICMS`), e cada item vendido grava uma "foto histórica" de preço e tributação no momento da emissão, protegendo cupons antigos de alterações futuras no cadastro.
3. **Visibilidade Gerencial:** Gestores precisam acompanhar fechamento de caixa por meio de pagamento, Curva ABC de produtos e alertas de reposição em tempo real.

---

## Stack Tecnológica

| Camada          | Tecnologias                                                                                           |
| :-------------- | :---------------------------------------------------------------------------------------------------- |
| **Back-end**    | Node.js, TypeScript, **NestJS 12**, `class-validator`, `class-transformer`                            |
| **ORM & Banco** | **Prisma ORM 7** (`@prisma/adapter-mssql`), **Microsoft SQL Server 2022** (Docker)                    |
| **Front-end**   | **Angular 22** (Standalone Components, Signals, Reactive Forms), **Tailwind CSS v4**, `ng-primitives` |

---

## Arquitetura e Diferenciais Técnicos

### 1. Modelagem Relacional no Microsoft SQL Server

- **Precisão Monetária:** Valores financeiros utilizam `DECIMAL(10, 2)` e alíquotas `DECIMAL(5, 2)` (evitando erros de ponto flutuante).
- **Proteção de Histórico Fiscal:** A relação `SaleItem -> Product` utiliza `onUpdate: NoAction, onDelete: NoAction` no SQL Server, evitando múltiplos caminhos de cascata e impedindo a exclusão física de produtos já vendidos em cupom.
- **CPF Sanitizado:** Armazenado como `VARCHAR(11)` (sem pontuação) para preservar zeros à esquerda.

```mermaid
erDiagram
    products ||--o{ sale_items : "possui"
    sales ||--|{ sale_items : "contém"

    products {
        string id PK
        string ean UK
        string name
        decimal costPrice
        decimal salePrice
        int stockQty
        int minStockQty
        string ncm
        string cfop
        string csosn
        decimal icmsRate
    }

    sales {
        string id PK
        int receiptNumber
        string customerCpf
        string paymentMethod
        decimal totalAmount
        decimal taxAmount
        decimal amountPaid
        decimal changeAmount
        string accessKey UK
        datetime createdAt
    }

    sale_items {
        string id PK
        string saleId FK
        string productId FK
        int quantity
        decimal unitPrice
        decimal subtotal
        string ncm
        string cfop
    }
```

### 2. Transações ACID (`$transaction`)

No endpoint `POST /sales`, toda a operação roda dentro de `prisma.$transaction`: 1. Valida existência e saldo em estoque de cada item. 2. Calcula subtotais, tributos aproximados e troco. 3. Decrementa o estoque dos produtos. 4. Gera chave de acesso simulada de 44 dígitos (`UF 25 - PB`) e grava `Sale` + `SaleItem` atomicamente. 5. Caso qualquer item falhe (ex.: estoque insuficiente), o SQL Server realiza **Rollback** automático de toda a operação.

### 3. Consultas T-SQL Puras (`$queryRaw`)

O endpoint `GET /sales/reports/dashboard` executa 3 consultas **T-SQL** em paralelo via `Promise.all`:
_ **Fechamento de Caixa:** `COUNT` e `SUM` agrupados por `paymentMethod`.
_ **Curva ABC:** `SELECT TOP 5` com `INNER JOIN` entre `sale_items` e `products`, ordenado por receita. \* **Alerta de Reposição:** Produtos onde `stockQty <= minStockQty`.

### 4. Gerador de XML NFC-e (SEFAZ Modelo 65)

O endpoint `GET /sales/:id/xml` gera e disponibiliza para download o XML fiscal estruturado (`<nfeProc>`, `<ide>`, `<emit>`, `<dest>`, `<det>`, `<ICMSTot>`, `<pag>` com códigos oficiais `<tPag>`).

---

## Telas do Sistema

### `/pdv` — Frente de Caixa

Busca rápida por código de barras (Enter) ou nome, carrinho reativo com Signals, cálculo de troco em tempo real e atalho de teclado **F2** para finalizar venda.

![Frente de Caixa PDV](docs/pdv.png)

### Modal de Cupom Fiscal (DANFE NFC-e) & Download XML

Exibição imediata do cupom térmico após a emissão com chave de acesso de 44 dígitos, tributos aproximados e exportação do XML SEFAZ.

![Cupom Fiscal DANFE NFC-e](docs/danfe-nfce.png)

### `/products` — Produtos & Estoque

Cadastro completo com campos fiscais (`NCM`, `CFOP`, `CSOSN`, `ICMS %`), acessibilidade via `ng-primitives` e badges de alerta para estoque baixo.

![Produtos e Estoque](docs/products.png)

### `/dashboard` — Relatórios SQL

Cards de faturamento por forma de pagamento, Curva ABC (Top 5) e alertas de reposição alimentados por consultas T-SQL puras.

![Relatórios SQL](docs/dashboard.png)

---

## Principais Endpoints da API

- `GET /products` • `GET /products/ean/:ean` • `POST /products` • `PATCH /products/:id` • `DELETE /products/:id`
- `GET /sales` • `GET /sales/:id` • `POST /sales` • `GET /sales/:id/xml` • `GET /sales/reports/dashboard`

---

## Como Rodar Localmente

### Pré-requisitos

- Node.js 20+
- Docker e Docker Compose

### 1. Subir o Microsoft SQL Server 2022

```powershell
docker compose up -d
```

### 2. Configurar e rodar o Back-end (`NestJS + Prisma 7`)

```powershell
cd backend
npm install
```

Crie o arquivo `backend/.env` com a string de conexão do SQL Server:

```env
DATABASE_URL="sqlserver://localhost:1433;database=pdvflow_db;user=sa;password=PDVflow@2026;encrypt=DANGER_PLAINTEXT;trustServerCertificate=true"
```

Gere o Prisma Client, aplique as migrations e inicie o servidor:

```powershell
npx prisma generate
npx prisma migrate dev
npm run start:dev
```

A API estará disponível em `http://localhost:3000`.

### 3. Rodar o Front-end (`Angular 22 + Tailwind v4`)

```powershell
cd frontend
npm install
npm start
```

Acesse `http://localhost:4200` no navegador.

---

## Autor

Desenvolvido por **Huann Almeida**  
[LinkedIn](https://www.linkedin.com/in/huannalmeida/) • [GitHub](https://github.com/huannvictor) • [Portfólio](https://www.huannalmeida.dev.br/)
