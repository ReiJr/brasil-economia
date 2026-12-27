# MBC Agentic Control Plane (Azure AI Foundry + Python)

Plano de controle multi-agente privado para operar o Portal **Movimento Brasil Conhece** ([brasilconhece.com.br](https://brasilconhece.com.br/index.html)) com **Observability**, controle do **Agente 04 (Artigos/Reels/Social)**, **Deploys & Rollbacks**, **Tópicos de Mudanças** e **Feature Flags Dinâmicas**.

## Arquitetura (Separação Estrita de Planos)
- **Data Plane Público (inalterado):** `mbcbr-prod-portal-swa` + `mbcbr-prod-mcp-api` (100% Read-Only).
- **Control Plane Privado (este módulo):** Azure AI Foundry (`mbcbr-prod-control-plane`), MCP Toolboxes internos (`mbcbr-prod-ctrl-mcp`, ingress interno), Azure App Configuration (**Free Tier**) e trilha de auditoria append-only (`control-plane-audit`).
- **Governança Determinística (`policy/risk_matrix.py` + `policy/hitl_workflow.py`):**
  - **Tier 0 (Read-Only):** autônomo.
  - **Tier 1 (Reversível / Beta / Kill Switch defensivo):** autônomo + auditado.
  - **Tier 2 (Produção / Social / Rollout 100% / Rollback):** pausa durável obrigatória (**HITL**) até aprovação explícita do operador.

## Quickstart Local (Sem Credenciais Azure)

```bash
cd control_plane
PYTHONPATH=src python -m mbc_control_plane.cli status
PYTHONPATH=src python -m mbc_control_plane.cli topics list
PYTHONPATH=src python -m mbc_control_plane.cli flags list
PYTHONPATH=src python -m mbc_control_plane.cli flags set ui.dark_mode --enabled --beta-only
PYTHONPATH=src python -m mbc_control_plane.cli foundry-sync
```

## Deploy Incremental no Azure (`rg-mbc-prod`)

1. Provisionar **Azure AI Foundry + App Configuration Free + Containers Privados + RBAC**:
   ```bash
   az deployment group create \
     --resource-group rg-mbc-prod \
     --template-file infra/azure/foundry_control_plane.bicep \
     --parameters @infra/azure/parameters.control_plane.example.json
   ```
2. Buildar e publicar as imagens privadas no ACR existente:
   ```bash
   az acr build --registry <acrName> --image mbc-ctrl-mcp:latest --file control_plane/Dockerfile.mcp control_plane
   az acr build --registry <acrName> --image mbc-ctrl-agent:latest --file control_plane/Dockerfile.agent control_plane
   ```
3. Sincronizar os 6 agentes no projeto **Azure AI Foundry**:
   ```bash
   AZURE_AI_PROJECT_ENDPOINT="https://<foundry>.services.ai.azure.com/api/projects/mbcbr-prod-control-plane" \
     mbc-ops foundry-sync --apply
   ```

## Rodando Testes

```bash
cd control_plane
PYTHONPATH=src python -m unittest discover -s tests -v
```
