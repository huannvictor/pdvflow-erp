# PDVFlow-ERP — Back-end (API REST)

API RESTful desenvolvida em **NestJS 12**, **TypeScript** e **Prisma ORM 7** conectada ao **Microsoft SQL Server 2022** (Docker) para gerenciar catálogo comercial/fiscal de produtos, vendas transacionais (ACID), emissão de XML NFC-e (modelo 65) e relatórios gerenciais em T-SQL puro.

---

## Stack e Principais Pacotes

* **Framework:** NestJS 12 (`@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`)
* **ORM & Driver:** Prisma 7 (`prisma`, `@prisma/client`) + `@prisma/adapter-mssql`
* **Banco de Dados:** Microsoft SQL Server 2022 (`sqlserver`)
* **Validação & Transformação:** `class-validator`, `class-transformer` (via `ValidationPipe` global com `whitelist: true` e `transform: true`)
* **Configuração:** `dotenv` + `prisma7.config.ts`

---

## Estrutura de Módulos (`src/`)

```text
src/
├── generated/prisma/        # Client gerado pelo Prisma 7 (ignorado no Git)
├── prisma/
│   ├── prisma.module.ts     # Módulo @Global() que exporta o PrismaService
│   └── prisma.service.ts    # Extends PrismaClient com adapter PrismaMssql
├── products/
│   ├── dto/                 # CreateProductDto e UpdateProductDto (validações fiscais)
│   ├── products.controller.ts
│   ├── products.service.ts  # CRUD + busca por código de barras (EAN)
│   └── products.module.ts
├── sales/
│   ├── dto/                 # CreateSaleDto e CreateSaleItemDto (aninhados)
│   ├── sales.controller.ts
│   ├── sales.service.ts     # Transação ACID, XML NFC-e e queries T-SQL
│   └── sales.module.ts
├── app.module.ts
└── main.ts                  # CORS, dotenv e ValidationPipe global
```

---

## Regras de Negócio e Banco de Dados

### Modelagem (`prisma/schema.prisma`)
* **`products` (`Product`):** EAN-13 único, preços com `@db.Decimal(10, 2)`, estoque atual/mínimo e campos fiscais (`ncm`, `cfop`, `csosn`, `icmsRate`).
* **`sales` (`Sale`):** Número de cupom (`autoincrement`), CPF opcional em `@db.VarChar(11)` (sem pontuação para preservar zeros à esquerda), forma de pagamento (`PIX`, `CREDIT`, `DEBIT`, `CASH`), totais, tributos aproximados, troco e chave de acesso única de 44 dígitos.
* **`sale_items` (`SaleItem`):** Grava `unitPrice`, `ncm` e `cfop` no momento da venda. A relação com `Product` usa `onUpdate: NoAction, onDelete: NoAction` (obrigatório para evitar múltiplos caminhos de cascata no SQL Server e proteger o histórico fiscal).

### Endpoints Principais

#### Produtos (`/products`)
* `POST /products` — Cadastra produto com validação de EAN, NCM (8 dígitos), CFOP (4 dígitos) e CSOSN (3 dígitos).
* `GET /products` — Lista produtos ordenados por nome.
* `GET /products/ean/:ean` — Busca rápida por código de barras para o PDV.
* `GET /products/:id` • `PATCH /products/:id` • `DELETE /products/:id`

#### Vendas & Relatórios (`/sales`)
* `POST /sales` — Executa toda a venda dentro de `prisma.$transaction`: valida estoque, decrementa saldos, calcula totais/impostos/troco, gera chave de 44 dígitos e grava `Sale` + `SaleItem` atomicamente (com rollback automático em caso de erro).
* `GET /sales` • `GET /sales/:id` — Lista ou detalha vendas com itens e produtos.
* `GET /sales/:id/xml` — Retorna XML fiscal (`Content-Type: application/xml`) no padrão SEFAZ NFC-e (modelo 65) com códigos oficiais `<tPag>`.
* `GET /sales/reports/dashboard` — Executa 3 consultas **T-SQL** em paralelo via `Promise.all` + `$queryRaw`:
  1. Fechamento de caixa por forma de pagamento (`GROUP BY`).
  2. Curva ABC com `SELECT TOP 5` e `INNER JOIN`.
  3. Alerta de reposição (`WHERE stockQty <= minStockQty`).

---

## Como Rodar

1. **Subir o SQL Server** (na raiz do monorepo):
   ```powershell
   docker compose up -d
   ```

2. **Configurar variáveis de ambiente (`backend/.env`):**
   ```env
   DATABASE_URL="sqlserver://localhost:1433;database=pdvflow_db;user=sa;password=PDVflow@2026;encrypt=DANGER_PLAINTEXT;trustServerCertificate=true"
   ```

3. **Instalar dependências, gerar Prisma Client e aplicar migrations:**
   ```powershell
   npm install
   npx prisma generate
   npx prisma migrate dev
   ```

4. **Popular dados iniciais (Seed):**
   ```powershell
   npx tsx prisma/seed.ts
   ```

5. **Iniciar o servidor:**
   ```powershell
   npm run start:dev
   ```
   A API ficará disponível em `http://localhost:3000`.
