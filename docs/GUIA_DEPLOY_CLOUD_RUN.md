# Guia de Deploy em Nuvem — ESSENCE Perfumaria (Neon + Google Cloud Run + Firebase Hosting)

Este guia explica **toda a arquitetura em nuvem** (custo **\$0/mês** no plano gratuito) e traz os passos exatos para subir a **Essence Perfumaria** com **Neon PostgreSQL**, **Google Cloud Run** e **Firebase Hosting**.

---

## 1. Arquitetura Escolhida (e o porquê de cada peça)

```mermaid
flowchart LR
    User["Usuário (Navegador)"] -->|"HTTPS (CDN Global)"| FH["Firebase Hosting\n(React frontend/dist)"]
    FH -->|"Rotas da SPA (/, /produto, /admin)"| SPA["index.html + Assets"]
    FH -->|"Rewrite /api/**, /health, /api-docs"| CR["Google Cloud Run\n(Docker: Node.js + Express)"]
    CR -->|"DATABASE_URL + SSL"| Neon["Neon PostgreSQL\n(us-east-1 Serverless)"]
    CR -->|"Pagamentos"| Stripe["Stripe API (Sandbox)"]
```

### Por que **Neon** em vez de **Supabase** para este projeto?
- O **Essence** já possui backend próprio completo (Express + JWT + bcrypt + regras de estoque e pedidos). Não precisamos de Auth/Storage automáticos do Supabase — apenas de um **PostgreSQL puro, rápido e gratuito**.
- O **Supabase Free** pausa o banco após **7 dias sem uso** (exigindo despausar manualmente no painel). Já o **Neon Free** escala a zero automaticamente e acorda em ~300 ms na primeira requisição, sem congelar seu projeto de portfólio.
- A região **`us-east-1`** (AWS US East) do Neon fica muito próxima à região **`us-east1`** (Tier 1 — free tier permanente) do **Google Cloud Run**.

### O que faz cada arquivo preparado no repositório?
- **`Dockerfile`** (raiz): empacota apenas o backend em 2 estágios (`node:22-alpine`). O estágio 1 instala só `dependencies` de produção (`npm ci --omit=dev`, descartando Jest e Puppeteer); o estágio 2 copia `backend/src`, `docs/swagger.json` e `database/`, roda com usuário não-root `node` e escuta na porta `PORT` (8080 no Cloud Run).
- **`.dockerignore`** (raiz): impede que `.git`, `.env`, `node_modules`, `frontend/` e `backups/` sejam enviados no build da imagem (deixa o deploy mais rápido e seguro).
- **`backend/src/server.js`**: escuta em `0.0.0.0:$PORT` e fecha o servidor HTTP + pool PostgreSQL graciosamente ao receber `SIGTERM` do Cloud Run.
- **`backend/src/config/database.js`**: detecta automaticamente `DATABASE_URL` e ativa SSL em hosts remotos.
- **`backend/src/app.js`**: ativa `app.set('trust proxy', 1)` para que o rate limiter do login leia o IP real atrás do proxy do Cloud Run.
- **`firebase.json`** (raiz): publica `frontend/dist` no Firebase Hosting e encaminha `/api/**`, `/health`, `/test-db` e `/api-docs/**` diretamente para o serviço `essence-api` no Cloud Run — **tudo no mesmo domínio, sem dor de cabeça com CORS**.

---

## 2. Passo 1 — Criar o Banco PostgreSQL na Nuvem (Neon)

> **Esta etapa precisa ser feita na sua conta** (login/autenticação externa).

1. Acesse https://neon.tech e crie uma conta gratuita (pode entrar com sua conta GitHub).
2. Clique em **New Project**:
   - **Project name:** `essence-perfumaria`
   - **Postgres version:** `17` (ou mais recente disponível)
   - **Region:** **US East (N. Virginia — `aws-us-east-1`)** *(mais perto do Cloud Run `us-east1`)*
   - **Database name:** `essence_db`
3. Na tela inicial do projeto, clique em **Connect** e copie a **Connection String** (`postgresql://usuario:senha@ep-...neon.tech/essence_db?sslmode=require`).
4. **Popular o banco na nuvem a partir do seu PC (PowerShell):**
   ```powershell
   cd "c:\Users\User Teste\Desktop\Projetos Pessoais\essence-perfumaria\backend"
   $env:DATABASE_URL = "COLE_AQUI_SUA_CONNECTION_STRING_DO_NEON"
   node setup.js
   node run-seeds.js
   Remove-Item Env:DATABASE_URL
   ```
   - Isso cria as **17 tabelas** e popula todos os **40 perfumes** direto no Neon!
5. *(Opcional)* **Ver no pgAdmin 4 Desktop:** clique com botão direito em **Servers → Register → Server**, coloque o host `ep-...neon.tech`, porta `5432`, database `essence_db`, usuário/senha do Neon e na aba **Parameters** marque `sslmode = require`.

---

## 3. Passo 2 — Publicar o Backend no Google Cloud Run

### 3.1 Preparar o projeto no Google Cloud
1. Acesse https://console.cloud.google.com/ e crie um projeto (ex.: `essence-perfumaria-prod`). Anote o **Project ID**.
   - *Nota:* o Google Cloud exige vincular uma conta de faturamento (*Billing Account*) para ativar o Cloud Run, mesmo ficando dentro da faixa gratuita (Tier 1 em `us-east1`: 2 milhões de requisições/mês grátis). Crie um **Budget Alert** de R\$ 1,00 em *Billing → Budgets & alerts* para total tranquilidade.
2. Instale o **Google Cloud CLI (`gcloud`)** no Windows:
   ```powershell
   winget install Google.CloudSDK
   ```
   *(Feche e reabra o PowerShell após instalar.)*
3. Autentique sua conta e configure o projeto:
   ```powershell
   gcloud auth login
   gcloud config set project SEU_PROJECT_ID
   gcloud config set run/region us-east1
   ```
4. Ative as APIs necessárias (só precisa rodar 1 vez):
   ```powershell
   gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com
   ```

### 3.2 Salvar segredos com segurança no Secret Manager
Em vez de deixar senhas em texto aberto, salve as 3 chaves no **Secret Manager**:

```powershell
# 1. DATABASE_URL do Neon
"COLE_SUA_DATABASE_URL_NEON" | gcloud secrets create essence-database-url --data-file=-

# 2. JWT_SECRET (crie uma string longa e aleatória)
"COLOQUE_UMA_CHAVE_JWT_FORTE_AQUI" | gcloud secrets create essence-jwt-secret --data-file=-

# 3. STRIPE_SECRET_KEY (sua chave sk_test_...)
"COLE_SUA_STRIPE_SECRET_KEY" | gcloud secrets create essence-stripe-secret --data-file=-
```

Dê permissão de leitura desses segredos para a Service Account padrão do Cloud Run:
```powershell
$PROJECT_NUMBER = (gcloud projects describe (gcloud config get-value project) --format="value(projectNumber)")
$SA = "$PROJECT_NUMBER-compute@developer.gserviceaccount.com"

gcloud secrets add-iam-policy-binding essence-database-url --member="serviceAccount:$SA" --role="roles/secretmanager.secretAccessor"
gcloud secrets add-iam-policy-binding essence-jwt-secret     --member="serviceAccount:$SA" --role="roles/secretmanager.secretAccessor"
gcloud secrets add-iam-policy-binding essence-stripe-secret  --member="serviceAccount:$SA" --role="roles/secretmanager.secretAccessor"
```

### 3.3 Fazer o deploy da API no Cloud Run
Na **raiz** da pasta `essence-perfumaria/`:

```powershell
cd "c:\Users\User Teste\Desktop\Projetos Pessoais\essence-perfumaria"

gcloud run deploy essence-api `
  --source . `
  --region us-east1 `
  --allow-unauthenticated `
  --min-instances 0 `
  --max-instances 3 `
  --memory 512Mi `
  --set-env-vars "NODE_ENV=production" `
  --set-secrets "DATABASE_URL=essence-database-url:latest,JWT_SECRET=essence-jwt-secret:latest,STRIPE_SECRET_KEY=essence-stripe-secret:latest"
```

Ao final, o Google devolve a URL do serviço (`https://essence-api-xxxxx-ue.a.run.app`). Teste:
- `https://SUA-URL/health` → `{"status":"ok","service":"essence-api"}`
- `https://SUA-URL/test-db` → lista das 17 tabelas do Neon!
- `https://SUA-URL/api/products` → catálogo com os 40 perfumes!

---

## 4. Passo 3 — Publicar o Frontend no Firebase Hosting (Conectado ao Cloud Run)

Como o Firebase e o Google Cloud compartilham o **mesmo projeto**, o Firebase Hosting consegue encaminhar `/api/**` direto para o `essence-api` no Cloud Run!

1. Acesse https://console.firebase.google.com/ → **Add project** → escolha o **mesmo projeto GCP** criado no Passo 2 (`SEU_PROJECT_ID`).
2. Faça login no Firebase CLI pelo terminal (sem precisar instalar globalmente):
   ```powershell
   cd "c:\Users\User Teste\Desktop\Projetos Pessoais\essence-perfumaria"
   npx firebase-tools login
   ```
3. Copie `.firebaserc.example` para `.firebaserc` e coloque o seu `SEU_PROJECT_ID` dentro.
4. Gere o build de produção do React usando **`VITE_API_URL=/api`** *(caminho relativo, pois o Firebase faz o proxy para o Cloud Run)*:
   ```powershell
   cd "c:\Users\User Teste\Desktop\Projetos Pessoais\essence-perfumaria\frontend"
   $env:VITE_API_URL = "/api"
   npm run build
   Remove-Item Env:VITE_API_URL
   ```
   *(A chave pública `VITE_STRIPE_PUBLIC_KEY` será lida automaticamente do seu `frontend/.env` local durante o `npm run build`.)*
5. Faça o deploy do Hosting a partir da raiz:
   ```powershell
   cd "c:\Users\User Teste\Desktop\Projetos Pessoais\essence-perfumaria"
   npx firebase-tools deploy --only hosting
   ```
6. Pronto! Sua loja completa estará no ar em **`https://SEU_PROJECT_ID.web.app`**, com frontend na CDN do Google, backend serverless no Cloud Run e banco PostgreSQL no Neon!

---

## 5. Extra — Como Testar o Container Docker Localmente

Se quiser ver o `Dockerfile` rodando na sua própria máquina (com o **Docker Desktop** aberto):

```powershell
cd "c:\Users\User Teste\Desktop\Projetos Pessoais\essence-perfumaria"

# 1. Construir a imagem
docker build -t essence-api .

# 2. Rodar conectando no seu PostgreSQL 19 Desktop (host.docker.internal)
docker run --rm -p 8080:8080 `
  --env-file backend/.env `
  -e DB_HOST=host.docker.internal `
  -e PORT=8080 `
  essence-api
```
Depois abra http://localhost:8080/health e http://localhost:8080/api/products!
