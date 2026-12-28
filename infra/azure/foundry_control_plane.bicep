targetScope = 'resourceGroup'

@description('Prefixo curto do ambiente (deve coincidir com infra/azure/main.bicep)')
@minLength(3)
@maxLength(10)
param projectPrefix string = 'mbcbr'

@description('Ambiente de implantação')
@allowed(['dev', 'prod'])
param environment string = 'prod'

@description('Região dos recursos de runtime (ACA, App Configuration, Storage) — deve coincidir com o ACA Environment existente')
param location string = resourceGroup().location

@description('Região do Azure AI Foundry (eastus2 ou swedencentral oferecem maior disponibilidade de Agent Service e modelos gpt-4.1)')
@allowed(['eastus2', 'eastus', 'westus', 'westus3', 'swedencentral', 'brazilsouth'])
param foundryLocation string = 'eastus2'

@description('Nome do Azure Container Registry existente (output acrName do main.bicep; deixe vazio para inferir pelo mesmo uniqueString)')
param existingAcrName string = ''

@description('Nome da Storage Account existente (output storageAccountName do main.bicep; deixe vazio para inferir)')
param existingStorageAccountName string = ''

@description('Nome do Key Vault existente (output keyVaultName do main.bicep; deixe vazio para inferir)')
param existingKeyVaultName string = ''

@description('Nome do Logic App agendador de artigos (infra/azure/scheduler_artigos_logicapp.bicep)')
param existingLogicAppName string = 'mbcbr-prod-scheduler-artigos'

@description('Imagem inicial do container de MCP Toolboxes privados do Control Plane')
param ctrlMcpImage string = 'mcr.microsoft.com/azuredocs/containerapps-helloworld:latest'

@description('Imagem inicial do container do Hosted Agent Runtime (mbc-commander + especialistas)')
param ctrlAgentImage string = 'mcr.microsoft.com/azuredocs/containerapps-helloworld:latest'

@description('Provisionar deployments padrão FinOps (gpt-4.1-mini + gpt-4.1) no Azure AI Foundry?')
param deployDefaultModels bool = true

@description('Deployment padrão do modelo econômico (especialistas operacionais)')
param miniModelName string = 'gpt-4.1-mini'

@description('Versão do modelo econômico no Foundry')
param miniModelVersion string = '2025-04-14'

@description('Deployment do modelo de raciocínio (Supervisor mbc-commander e revisão editorial)')
param reasoningModelName string = 'gpt-4.1'

@description('Versão do modelo de raciocínio no Foundry')
param reasoningModelVersion string = '2025-04-14'

@description('Object ID do Entra ID do operador humano principal (opcional; recebe Azure AI User no Foundry)')
param operatorPrincipalId string = ''

var suffix = uniqueString(resourceGroup().id, projectPrefix, environment)
var baseName = '${projectPrefix}-${environment}'
var acrName = !empty(existingAcrName) ? existingAcrName : toLower(replace('${projectPrefix}${environment}${take(suffix, 6)}', '-', ''))
var storageName = !empty(existingStorageAccountName) ? existingStorageAccountName : toLower(replace('${projectPrefix}${environment}${take(suffix, 8)}', '-', ''))
var keyVaultName = !empty(existingKeyVaultName) ? existingKeyVaultName : toLower(take('${projectPrefix}-${environment}-kv-${take(suffix, 4)}', 24))
var foundryAccountName = toLower(take('${projectPrefix}-${environment}-foundry-${take(suffix, 5)}', 32))
var foundryProjectName = '${baseName}-control-plane'
var appConfigName = toLower(take('${projectPrefix}-${environment}-appcfg-${take(suffix, 5)}', 40))

// ============================================================================
// 1. Referências aos recursos já existentes do Portal MBC (main.bicep)
// ============================================================================

resource logAnalytics 'Microsoft.OperationalInsights/workspaces@2023-09-01' existing = {
  name: '${baseName}-law'
}

resource appInsights 'Microsoft.Insights/components@2020-02-02' existing = {
  name: '${baseName}-appi'
}

resource acaEnv 'Microsoft.App/managedEnvironments@2024-03-01' existing = {
  name: '${baseName}-aca-env'
}

resource acr 'Microsoft.ContainerRegistry/registries@2023-07-01' existing = {
  name: acrName
}

resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' existing = {
  name: storageName
}

resource blobService 'Microsoft.Storage/storageAccounts/blobServices@2023-05-01' existing = {
  parent: storage
  name: 'default'
}

resource keyVault 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: keyVaultName
}

resource publicMcpApp 'Microsoft.App/containerApps@2024-03-01' existing = {
  name: '${baseName}-mcp-api'
}

resource schedulerLogicApp 'Microsoft.Logic/workflows@2019-05-01' existing = if (!empty(existingLogicAppName)) {
  name: existingLogicAppName
}

// ============================================================================
// 2. Container privado de auditoria imutável do Control Plane (Blob Storage)
// ============================================================================

resource auditContainer 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  parent: blobService
  name: 'control-plane-audit'
  properties: {
    publicAccess: 'None'
  }
}

// ============================================================================
// 3. Azure App Configuration — Free Tier (US$ 0/mês) para Feature Flags Runtime
// ============================================================================

resource appConfig 'Microsoft.AppConfiguration/configurationStores@2024-05-01' = {
  name: appConfigName
  location: location
  sku: {
    name: 'free'
  }
  identity: {
    type: 'SystemAssigned'
  }
  tags: {
    projeto: 'movimento-brasil-conhece'
    componente: 'control-plane-feature-flags'
    finops: 'free-tier'
  }
  properties: {
    disableLocalAuth: true
    enablePurgeProtection: false
    publicNetworkAccess: 'Enabled'
  }
}

// ============================================================================
// 4. Azure AI Foundry (Unified AIServices Account + Native Project)
// ============================================================================

resource foundryAccount 'Microsoft.CognitiveServices/accounts@2025-04-01-preview' = {
  name: foundryAccountName
  location: foundryLocation
  kind: 'AIServices'
  sku: {
    name: 'S0'
  }
  identity: {
    type: 'SystemAssigned'
  }
  tags: {
    projeto: 'movimento-brasil-conhece'
    componente: 'agentic-control-plane'
  }
  properties: {
    allowProjectManagement: true
    customSubDomainName: foundryAccountName
    publicNetworkAccess: 'Enabled'
    disableLocalAuth: false
  }
}

resource foundryProject 'Microsoft.CognitiveServices/accounts/projects@2025-04-01-preview' = {
  parent: foundryAccount
  name: foundryProjectName
  location: foundryLocation
  identity: {
    type: 'SystemAssigned'
  }
  tags: {
    projeto: 'movimento-brasil-conhece'
    componente: 'agentic-control-plane'
  }
  properties: {
    displayName: 'MBC Agentic Control Plane'
    description: 'Plano de controle multi-agente em Python para Observability, Artigos (Agente 04), Deploys, Tópicos e Feature Flags do Portal Movimento Brasil Conhece.'
  }
}

resource miniDeployment 'Microsoft.CognitiveServices/accounts/deployments@2025-04-01-preview' = if (deployDefaultModels) {
  parent: foundryAccount
  name: miniModelName
  dependsOn: [
    foundryProject
  ]
  sku: {
    name: 'GlobalStandard'
    capacity: 30
  }
  properties: {
    model: {
      format: 'OpenAI'
      name: miniModelName
      version: miniModelVersion
    }
    versionUpgradeOption: 'OnceNewDefaultVersionAvailable'
  }
}

resource reasoningDeployment 'Microsoft.CognitiveServices/accounts/deployments@2025-04-01-preview' = if (deployDefaultModels) {
  parent: foundryAccount
  name: reasoningModelName
  dependsOn: [
    miniDeployment
  ]
  sku: {
    name: 'GlobalStandard'
    capacity: 15
  }
  properties: {
    model: {
      format: 'OpenAI'
      name: reasoningModelName
      version: reasoningModelVersion
    }
    versionUpgradeOption: 'OnceNewDefaultVersionAvailable'
  }
}

// ============================================================================
// 5. MCP Toolboxes Privados do Control Plane (ACA Ingress Interno, Scale-to-Zero)
// ============================================================================

resource ctrlMcpApp 'Microsoft.App/containerApps@2024-03-01' = {
  name: '${baseName}-ctrl-mcp'
  location: location
  identity: {
    type: 'SystemAssigned'
  }
  tags: {
    projeto: 'movimento-brasil-conhece'
    componente: 'control-plane-mcp-private'
  }
  properties: {
    managedEnvironmentId: acaEnv.id
    configuration: {
      activeRevisionsMode: 'Multiple'
      ingress: {
        external: false
        targetPort: 8090
        transport: 'http'
        allowInsecure: false
      }
    }
    template: {
      containers: [
        {
          name: 'mbc-ctrl-mcp'
          image: ctrlMcpImage
          resources: {
            cpu: json('0.25')
            memory: '0.5Gi'
          }
          env: [
            { name: 'MBC_ENVIRONMENT', value: environment }
            { name: 'AZURE_RESOURCE_GROUP', value: resourceGroup().name }
            { name: 'AZURE_SUBSCRIPTION_ID', value: subscription().subscriptionId }
            { name: 'AZURE_LOG_ANALYTICS_WORKSPACE_ID', value: logAnalytics.properties.customerId }
            { name: 'AZURE_APPCONFIG_ENDPOINT', value: appConfig.properties.endpoint }
            { name: 'AZURE_STORAGE_ACCOUNT_NAME', value: storage.name }
            { name: 'AZURE_AUDIT_CONTAINER', value: auditContainer.name }
            { name: 'AZURE_KEYVAULT_URI', value: keyVault.properties.vaultUri }
            { name: 'AZURE_LOGIC_APP_NAME', value: existingLogicAppName }
            { name: 'MBC_PUBLIC_MCP_URL', value: 'https://${publicMcpApp.properties.configuration.ingress.fqdn}' }
            { name: 'APPLICATIONINSIGHTS_CONNECTION_STRING', value: appInsights.properties.ConnectionString }
          ]
        }
      ]
      scale: {
        minReplicas: 0
        maxReplicas: 2
      }
    }
  }
}

// ============================================================================
// 6. Control Plane Agent Runtime (Hosted Agent / Responses Server em Python)
// ============================================================================

resource ctrlAgentApp 'Microsoft.App/containerApps@2024-03-01' = {
  name: '${baseName}-ctrl-agent'
  location: location
  identity: {
    type: 'SystemAssigned'
  }
  tags: {
    projeto: 'movimento-brasil-conhece'
    componente: 'control-plane-agent-runtime'
  }
  properties: {
    managedEnvironmentId: acaEnv.id
    configuration: {
      activeRevisionsMode: 'Multiple'
      ingress: {
        external: false
        targetPort: 8088
        transport: 'http'
        allowInsecure: false
      }
    }
    template: {
      containers: [
        {
          name: 'mbc-ctrl-agent'
          image: ctrlAgentImage
          resources: {
            cpu: json('0.5')
            memory: '1Gi'
          }
          env: [
            { name: 'MBC_ENVIRONMENT', value: environment }
            { name: 'AZURE_AI_PROJECT_ENDPOINT', value: 'https://${foundryAccountName}.services.ai.azure.com/api/projects/${foundryProjectName}' }
            { name: 'AZURE_AI_MODEL_SUPERVISOR', value: reasoningModelName }
            { name: 'AZURE_AI_MODEL_SPECIALIST', value: miniModelName }
            { name: 'MBC_PRIVATE_MCP_BASE_URL', value: 'https://${ctrlMcpApp.properties.configuration.ingress.fqdn}' }
            { name: 'AZURE_STORAGE_ACCOUNT_NAME', value: storage.name }
            { name: 'AZURE_AUDIT_CONTAINER', value: auditContainer.name }
            { name: 'AZURE_APPCONFIG_ENDPOINT', value: appConfig.properties.endpoint }
            { name: 'APPLICATIONINSIGHTS_CONNECTION_STRING', value: appInsights.properties.ConnectionString }
            { name: 'OTEL_SERVICE_NAME', value: 'mbc-agentic-control-plane' }
          ]
        }
      ]
      scale: {
        minReplicas: 0
        maxReplicas: 2
      }
    }
  }
}

// ============================================================================
// 7. RBAC Least-Privilege (Zero API Key Hardcoded)
// ============================================================================

var acrPullRoleId = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '7f951dda-4ed3-4680-a7ca-43fe172d538d')
var kvSecretsUserRoleId = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '4633458b-17de-408a-b874-0445c86b69e6')
var logAnalyticsReaderRoleId = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '73c42c96-874c-492b-b04d-ab87d138a893')
var monitoringReaderRoleId = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '43d0d8ad-25c7-4714-9337-8ba259a9fe05')
var appConfigOwnerRoleId = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '5ae67dd6-50cb-40e7-96ff-dc2bfa4b606b')
var appConfigReaderRoleId = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '516239f1-63e1-4d78-a4de-a74fb236a071')
var blobContributorRoleId = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', 'ba92f5b4-2d11-453d-a403-e96b0029c9fe')
var azureAiUserRoleId = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '53ca6127-db72-4b80-b1b0-d745d6d5456d')
var logicAppContributorRoleId = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '87a39d53-fc1b-424a-814c-f7e04687dc9e')

// ACR Pull para ambos os containers privados
resource ctrlMcpAcrPull 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(acr.id, ctrlMcpApp.id, acrPullRoleId)
  scope: acr
  properties: {
    roleDefinitionId: acrPullRoleId
    principalId: ctrlMcpApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

resource ctrlAgentAcrPull 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(acr.id, ctrlAgentApp.id, acrPullRoleId)
  scope: acr
  properties: {
    roleDefinitionId: acrPullRoleId
    principalId: ctrlAgentApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

// Observability Read-Only para o MCP Ops
resource ctrlMcpLawReader 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(logAnalytics.id, ctrlMcpApp.id, logAnalyticsReaderRoleId)
  scope: logAnalytics
  properties: {
    roleDefinitionId: logAnalyticsReaderRoleId
    principalId: ctrlMcpApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

resource ctrlMcpMonitoringReader 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(resourceGroup().id, ctrlMcpApp.id, monitoringReaderRoleId)
  scope: resourceGroup()
  properties: {
    roleDefinitionId: monitoringReaderRoleId
    principalId: ctrlMcpApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

// Key Vault Secrets User (para GitHub App private key / tokens)
resource ctrlMcpKvSecrets 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(keyVault.id, ctrlMcpApp.id, kvSecretsUserRoleId)
  scope: keyVault
  properties: {
    roleDefinitionId: kvSecretsUserRoleId
    principalId: ctrlMcpApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

// App Configuration: Owner apenas para ctrl-mcp; Reader somente-leitura para o portal público
resource ctrlMcpAppConfigOwner 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(appConfig.id, ctrlMcpApp.id, appConfigOwnerRoleId)
  scope: appConfig
  properties: {
    roleDefinitionId: appConfigOwnerRoleId
    principalId: ctrlMcpApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

resource publicMcpAppConfigReader 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(appConfig.id, publicMcpApp.id, appConfigReaderRoleId)
  scope: appConfig
  properties: {
    roleDefinitionId: appConfigReaderRoleId
    principalId: publicMcpApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

// Audit Trail Blob Container (escopado apenas ao container control-plane-audit)
resource ctrlAgentAuditBlob 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(auditContainer.id, ctrlAgentApp.id, blobContributorRoleId)
  scope: auditContainer
  properties: {
    roleDefinitionId: blobContributorRoleId
    principalId: ctrlAgentApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

resource ctrlMcpAuditBlob 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(auditContainer.id, ctrlMcpApp.id, blobContributorRoleId)
  scope: auditContainer
  properties: {
    roleDefinitionId: blobContributorRoleId
    principalId: ctrlMcpApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

// Foundry AI User para o Agent Runtime e (opcionalmente) para o operador humano
resource ctrlAgentFoundryUser 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(foundryAccount.id, ctrlAgentApp.id, azureAiUserRoleId)
  scope: foundryAccount
  properties: {
    roleDefinitionId: azureAiUserRoleId
    principalId: ctrlAgentApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

resource operatorFoundryUser 'Microsoft.Authorization/roleAssignments@2022-04-01' = if (!empty(operatorPrincipalId)) {
  name: guid(foundryAccount.id, operatorPrincipalId, azureAiUserRoleId)
  scope: foundryAccount
  properties: {
    roleDefinitionId: azureAiUserRoleId
    principalId: operatorPrincipalId
    principalType: 'User'
  }
}

// Logic App Contributor escopado apenas ao agendador editorial (pausa/retomada pelo editorial-director)
resource ctrlMcpLogicAppContributor 'Microsoft.Authorization/roleAssignments@2022-04-01' = if (!empty(existingLogicAppName)) {
  name: guid(resourceGroup().id, existingLogicAppName, ctrlMcpApp.id, logicAppContributorRoleId)
  scope: schedulerLogicApp
  properties: {
    roleDefinitionId: logicAppContributorRoleId
    principalId: ctrlMcpApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

// ============================================================================
// Outputs
// ============================================================================

output foundryAccountName string = foundryAccount.name
output foundryProjectName string = foundryProject.name
output foundryProjectEndpoint string = 'https://${foundryAccount.name}.services.ai.azure.com/api/projects/${foundryProject.name}'
output appConfigurationName string = appConfig.name
output appConfigurationEndpoint string = appConfig.properties.endpoint
output privateControlMcpFqdn string = ctrlMcpApp.properties.configuration.ingress.fqdn
output privateControlAgentFqdn string = ctrlAgentApp.properties.configuration.ingress.fqdn
output auditBlobContainer string = auditContainer.name
