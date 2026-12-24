# 💎 Essence - E-Commerce de Perfumaria de Luxo e Nicho

![Status](https://img.shields.io/badge/Status-Release_1.0-success)
![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?logo=node.js)
![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?logo=postgresql)
![Cypress](https://img.shields.io/badge/Cypress-E2E_Tests-17202C?logo=cypress)

<br>

> [!TIP]
> **🚀 Projeto em Produção (Deploy Online — Firebase Hosting + Google Cloud Run + Neon PostgreSQL):**
> [Clique aqui para acessar o Essence Perfumaria](https://essence-perfumaria-2026.web.app/)
> · [Documentação Swagger da API](https://essence-perfumaria-2026.web.app/api-docs/)

## 📌 Sobre o Projeto
**Essence** é uma plataforma de e-commerce responsiva especializada em perfumaria de luxo e nicho. O projeto foi desenvolvido para oferecer uma experiência de compra sensorial e guiada, mitigando as barreiras de confiança através de uma curadoria técnica (Pirâmide Olfativa) e design focado em UX (Mobile-first).

---

## 🚀 Principais Funcionalidades

* **Catálogo Especializado:** 40 perfumes com fichas técnicas detalhadas (notas de topo, coração e base), variações de volume (SKUs), filtros dinâmicos e busca ágil.
* **Quiz Olfativo:** Algoritmo lógico que recomenda perfumes com base nas preferências do usuário.
* **Carrinho e Checkout Seguros:** Trava transacional de estoque (`FOR UPDATE`). Pagamentos via Cartão de Crédito (API Stripe nativa) e PIX Simulado.
* **Painel Administrativo:** Dashboard com indicadores de vendas, controle de inventário e exportação nativa de relatórios (CSV e PDF).
* **Segurança:** Autenticação via JWT, senhas hasheadas (Bcrypt), *Rate Limiting* contra força bruta (`trust proxy` pronto para Cloud Run), Helmet e queries 100% parametrizadas.

---

## 🛠️ Stack Tecnológica

* **Frontend:** React 19, Vite, Axios, `@stripe/react-stripe-js`, Chart.js, Vanilla CSS (hospedado no **Firebase Hosting**).
* **Backend:** Node.js, Express, `pg` (node-postgres), Stripe API (container Docker no **Google Cloud Run** + **Secret Manager**).
* **Banco de Dados:** PostgreSQL (Relacional, 17 tabelas normalizadas — hospedado no **Neon PostgreSQL** e compatível com PostgreSQL local e Cloud SQL).
* **Qualidade e Testes:** Jest, Supertest (Unitários e Integração) e Cypress (Testes End-to-End).
* **Deploy em Nuvem:** veja o passo a passo completo em [docs/GUIA_DEPLOY_CLOUD_RUN.md](docs/GUIA_DEPLOY_CLOUD_RUN.md).

---

## 📸 Telas do Sistema

Para ilustrar a interface e o funcionamento da plataforma, abaixo estão algumas das telas principais desenvolvidas:

| Página Inicial (Vitrine) | Detalhes do Perfume |
| :---: | :---: |
| <img src="docs/home.png" width="400"> | <img src="docs/product.png" width="400"> |

| Painel do Administrador | Histórico de Pedidos |
| :---: | :---: |
| <img src="docs/admin.png" width="400"> | <img src="docs/orders.png" width="400"> |

<br>

<p align="center">
  <b>Sacola de Compras (Carrinho)</b><br>
  <img src="docs/cart.png" width="800">
</p>

---

## ⚙️ Instalação e Configuração

Siga os passos abaixo para rodar a aplicação no seu ambiente local:

### 1. Pré-requisitos
* **Node.js** (v18 ou superior)
* **PostgreSQL** (v14+ rodando localmente na porta padrão `5432`, com pgAdmin 4 opcional)
* Git

### 2. Configuração do Backend e Banco de Dados
```bash
# Navegue até a pasta do servidor
cd backend

# Instale as dependências
npm install

# Crie o arquivo .env a partir do .env.example e preencha:
# DB_HOST=localhost
# DB_PORT=5432
# DB_USER=postgres
# DB_PASSWORD=sua_senha_do_postgres
# DB_NAME=essence_db
# PORT=3001
# JWT_SECRET=sua_chave_secreta
# STRIPE_SECRET_KEY=sk_test_sua_chave_stripe

# Crie o banco essence_db e as 17 tabelas automaticamente
node setup.js

# Popule o banco com os seeds unificados (40 perfumes + dados de teste)
node run-seeds.js

# Inicie o servidor backend (porta 3001 por padrão)
npm run dev
```

*(Você também pode executar manualmente `database/schema.sql` e `database/seeds.sql` via Query Tool do **pgAdmin 4** no banco `essence_db`.)*

### 3. Configuração do Frontend
```bash
# Abra um novo terminal e navegue até a pasta do frontend
cd frontend

# Instale as dependências
npm install

# (Opcional) Crie frontend/.env com:
# VITE_API_URL=http://localhost:3001/api
# VITE_STRIPE_PUBLIC_KEY=pk_test_sua_chave_publica_stripe

# Inicie o servidor frontend (porta 5173 via Vite)
npm run dev
```

> **Acesso:** Abra seu navegador em `http://localhost:5173` para visualizar a loja.

---

## 🧪 Como rodar os Testes

O projeto conta com **140+ casos de teste** no backend e suíte E2E no frontend.

**Para testes de Backend (Unitários e Integração):**
```bash
cd backend
npm run test
```

**Para testes End-to-End (Simulação visual de usuário no Front):**
1. Certifique-se de que o backend e frontend estão rodando.
2. Abra um novo terminal na pasta do frontend:
```bash
cd frontend
npm run cypress:open
```
3. Selecione "E2E Testing" e clique no navegador escolhido para ver a suíte rodando visualmente.

---

## 📚 Documentação da API (Swagger)
Com o backend rodando, você pode acessar a documentação completa dos endpoints interativos através do Swagger UI em:
`http://localhost:3001/api-docs`
