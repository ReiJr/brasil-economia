# Guia de Deploy do Movimento Brasil Conhece (MBC) no Microsoft Azure

Arquitetura **FinOps-first** (~US\$ 10 a US\$ 35/mês dentro dos seus créditos Azure), provisionada via Bicep na região **`brazilsouth`** (São Paulo) com **scale-to-zero** no servidor MCP/API e **Budget Alert mensal**.

---

## O que este template cria (`infra/azure/main.bicep`)
- **Azure Static Web Apps (`mbcbr-prod-portal-swa`)**: entrega `dist/mbc/` (3 pilares + Boletins + PWA + `api/v1/*.json`) com HTTPS e CDN global.
- **Azure Container Apps (`mbcbr-prod-mcp-api`)**: roda `portal_mbc/mcp/server.mjs --http` (`POST /mcp` + `/api/v1/*`) em container Node 24 Alpine, `minReplicas: 0`, `maxReplicas: 5`, Managed Identity e zero credenciais fixas.
- **Azure Container Registry (Basic)**: armazena a imagem `mbc-mcp-api`.
- **Azure Storage Account (`Standard_LRS`)**: containers `raw-snapshots` e `boletins-backup`.
- **Azure Key Vault (RBAC)** + **Log Analytics (cota 0.5 GB/dia)** + **Application Insights**.
- **Azure Consumption Budget**: alertas automáticos em 50%, 80% e 100% do limite mensal configurado (padrão: US\$ 50/mês).

---

## Passo a Passo (5 comandos via Azure CLI)

### 1. Login e seleção da assinatura com seus créditos
```bash
az login
az account list --output table
az account set --subscription "<SUBSCRIPTION_ID>"
```

### 2. Criar o Resource Group em São Paulo (`brazilsouth`)
```bash
az group create --name rg-mbc-prod --location brazilsouth
```

### 3. Provisionar toda a infraestrutura com Bicep (incluindo Budget Alert)
Copie `infra/azure/parameters.example.json` para `infra/azure/parameters.local.json`, preencha seu e-mail em `budgetAlertEmail` e execute:

```bash
az deployment group create \
  --resource-group rg-mbc-prod \
  --template-file infra/azure/main.bicep \
  --parameters @infra/azure/parameters.local.json
```

Ao final, anote os outputs:
- `portalStaticWebAppHost` (URL pública do Portal Web/PWA)
- `mcpApiFqdn` (URL pública da API REST e do MCP remoto `https://<fqdn>/mcp`)
- `acrName` e `containerAppName`

### 4. Pegar o token do Static Web App e configurar os Secrets/Variables no GitHub
```bash
az staticwebapp secrets list \
  --name mbcbr-prod-portal-swa \
  --resource-group rg-mbc-prod \
  --query "properties.apiKey" -o tsv
```

No GitHub (**Settings → Secrets and variables → Actions**):
- **Secrets:**
  - `AZURE_STATIC_WEB_APPS_API_TOKEN` *(saída do comando acima)*
  - `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` *(Federated Identity OIDC para deploy sem senha no Container App)*
- **Variables:**
  - `AZURE_RESOURCE_GROUP` = `rg-mbc-prod`
  - `AZURE_ACR_NAME` = `<output acrName>`
  - `AZURE_CONTAINER_APP_NAME` = `mbcbr-prod-mcp-api`

### 5. Primeiro build e teste do MCP remoto no Azure
Dispare o workflow **`.github/workflows/deploy-mbc-azure.yml`** na aba **Actions** do GitHub (ou faça push na `main`). Depois valide o endpoint remoto:

```bash
curl https://<mcpApiFqdn>/health
curl -X POST https://<mcpApiFqdn>/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

---

## Conectando ChatGPT, Claude e Futuro Assistente Gemini/Android
- **ChatGPT (MCP Connector / OpenAPI Actions):**
  - Endpoint MCP: `https://<mcpApiFqdn>/mcp`
  - OpenAPI 3.1: `https://<portalStaticWebAppHost>/api/v1/openapi.json`
- **Agente Escritor com Azure AI Foundry (opcional):**
  - Crie um deployment `gpt-4o-mini` ou `gpt-4.1-mini` no Azure AI Foundry, guarde a chave no **Key Vault** criado acima e rode `node escritor/gerar_boletins.mjs --com-ia` (todos os textos de IA nascem em `rascunho_pendente_revisao` e passam pelo gate editorial antes de publicar).
