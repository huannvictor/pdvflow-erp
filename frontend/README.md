# PDVFlow-ERP — Front-end (Angular)

Interface web desenvolvida em **Angular 22** (Standalone Components, Signals e Zoneless), **Tailwind CSS v4** e **ng-primitives** para operar a Frente de Caixa (PDV), o cadastro comercial/fiscal de produtos e o painel de indicadores SQL em tempo real.

---

## Stack e Principais Pacotes

* **Framework:** Angular `22.3.0` (`@angular/core`, `@angular/router`, `@angular/forms`, `@angular/common/http`)
* **Estilização:** Tailwind CSS v4 (`tailwindcss`, `@tailwindcss/postcss`, `postcss` via `.postcssrc.json`)
* **Acessibilidade & Primitivos UI:** `ng-primitives` (`NgpButton`, `NgpInput`, `NgpFormField`, `NgpLabel`)
* **Estado Reativo:** Angular **Signals** (`signal()`, `computed()`)

---

## Estrutura de Pastas (`src/app/`)

```text
src/app/
├── core/
│   ├── models/
│   │   └── erp.models.ts       # Interfaces TypeScript (Product, Sale, DashboardReports)
│   └── services/
│       ├── product.ts          # ProductService (HttpClient -> /products)
│       └── sale.ts             # SaleService (HttpClient -> /sales, XML e dashboard)
├── pages/
│   ├── pdv/                    # Rota /pdv — Frente de Caixa + Modal DANFE NFC-e
│   ├── products/               # Rota /products — Cadastro fiscal e controle de estoque
│   └── dashboard/              # Rota /dashboard — Relatórios SQL (T-SQL)
├── app.config.ts               # provideRouter + provideHttpClient()
├── app.routes.ts               # Roteamento SPA com fallback para /pdv
├── app.ts / app.html           # Shell principal e navegação superior
```

---

## Funcionalidades por Tela

### 1. Frente de Caixa (`/pdv`)
* Busca rápida por código de barras (Enter) ou filtro por nome em tempo real (`computed()`).
* Carrinho reativo com controle de quantidade respeitando o saldo em estoque.
* Sanitização de CPF (remove pontuação antes de enviar os 11 dígitos para a API).
* Cálculo automático de troco quando a forma de pagamento é `CASH` (Dinheiro).
* Atalho de teclado **`F2`** via `@HostListener('window:keydown.F2')` para finalizar a venda.
* Modal de **DANFE NFC-e** (estilo bobina térmica) exibindo itens, NCM, tributos aproximados, chave de acesso de 44 dígitos e botão de **download do XML** (`Blob` + `URL.createObjectURL`).

### 2. Produtos & Estoque (`/products`)
* Formulário reativo (`FormBuilder`) com validações comerciais e fiscais (`EAN`, `NCM`, `CFOP`, `CSOSN`, `ICMS %`).
* Campos acessíveis ligando `<label ngpLabel>` e `<input ngpInput>` via `ngpFormField`.
* Listagem com `CurrencyPipe` (`BRL`) e badges visuais destacando em vermelho produtos com `stockQty <= minStockQty`.

### 3. Relatórios Gerenciais (`/dashboard`)
* Faturamento total calculado com `computed()` e cards por forma de pagamento (`PIX`, `CASH`, `CREDIT`, `DEBIT`).
* Tabela **Curva ABC** com o Top 5 de produtos por receita.
* Painel de **Alerta de Reposição de Estoque** consumindo os dados do SQL Server.

---

## Como Rodar

1. Certifique-se de que o **back-end** está rodando em `http://localhost:3000`.
2. Instale as dependências e inicie o servidor de desenvolvimento:
   ```powershell
   npm install
   npm start
   ```
3. Acesse `http://localhost:4200` no navegador.
