targetScope = 'resourceGroup'

@description('Prefixo curto do ambiente (somente letras minúsculas e números, 3-10 chars)')
@minLength(3)
@maxLength(10)
param projectPrefix string = 'mbcbr'

@description('Ambiente de implantação')
@allowed(['dev', 'prod'])
param environment string = 'prod'

@description('Região principal no Brasil (Container Apps, Storage, Key Vault, ACR)')
param location string = 'brazilsouth'

@description('Região do Azure Static Web Apps (SWA usa regiões específicas: eastus2, centralus, westus2, westeurope, eastasia)')
@allowed(['eastus2', 'centralus', 'westus2', 'westeurope', 'eastasia'])
param swaLocation string = 'eastus2'

@description('SKU do Azure Static Web Apps (Free = US$ 0/mês, Standard = ~US$ 9/mês)')
@allowed(['Free', 'Standard'])
param swaSku string = 'Free'

@description('Imagem inicial do Container App (substituída no primeiro deploy CI/CD)')
param containerImage string = 'mcr.microsoft.com/azuredocs/containerapps-helloworld:latest'

@description('Modo de revisões do Container App público (Multiple habilita canary e rollback instantâneo pelo Control Plane)')
@allowed(['Single', 'Multiple'])
param mcpActiveRevisionsMode string = 'Multiple'

@description('Orçamento mensal em USD para alerta de FinOps')
@minValue(10)
@maxValue(500)
param monthlyBudgetUsd int = 50

@description('E-mail para alertas de orçamento FinOps (deixe vazio para não criar Budget agora)')
param budgetAlertEmail string = ''

@description('Data de início do orçamento mensal (YYYY-MM-01)')
param budgetStartDate string = '2027-01-01'

var suffix = uniqueString(resourceGroup().id, projectPrefix, environment)
var baseName = '${projectPrefix}-${environment}'
var acrName = toLower(replace('${projectPrefix}${environment}${take(suffix, 6)}', '-', ''))
var storageName = toLower(replace('${projectPrefix}${environment}${take(suffix, 8)}', '-', ''))
var keyVaultName = toLower(take('${projectPrefix}-${environment}-kv-${take(suffix, 4)}', 24))

// 1. Observabilidade FinOps-first (cota diária limitada a 0.5 GB/dia)
resource logAnalytics 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: '${baseName}-law'
  location: location
  properties: {
    sku: {
      name: 'PerGB2018'
    }
    retentionInDays: 30
    workspaceCapping: {
      dailyQuotaGb: json('0.5')
    }
  }
}

resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: '${baseName}-appi'
  location: location
  kind: 'web'
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: logAnalytics.id
  }
}

// 2. Storage Account (Snapshots raw com SHA-256 + backup de SQLite e boletins)
resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: storageName
  location: location
  sku: {
    name: 'Standard_LRS'
  }
  kind: 'StorageV2'
  properties: {
    minimumTlsVersion: 'TLS1_2'
    supportsHttpsTrafficOnly: true
    allowBlobPublicAccess: false
    accessTier: 'Hot'
  }
}

resource blobService 'Microsoft.Storage/storageAccounts/blobServices@2023-05-01' = {
  parent: storage
  name: 'default'
}

resource rawSnapshotsContainer 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  parent: blobService
  name: 'raw-snapshots'
  properties: {
    publicAccess: 'None'
  }
}

resource boletinsBackupContainer 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  parent: blobService
  name: 'boletins-backup'
  properties: {
    publicAccess: 'None'
  }
}

// 3. Key Vault (RBAC nativo — zero segredo hardcoded)
resource keyVault 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: keyVaultName
  location: location
  properties: {
    tenantId: subscription().tenantId
    sku: {
      family: 'A'
      name: 'standard'
    }
    enableRbacAuthorization: true
    enableSoftDelete: true
    softDeleteRetentionInDays: 30
  }
}

// 4. Azure Container Registry (Basic — para imagem do MCP/API)
resource acr 'Microsoft.ContainerRegistry/registries@2023-07-01' = {
  name: acrName
  location: location
  sku: {
    name: 'Basic'
  }
  properties: {
    adminUserEnabled: false
  }
}

// 5. Azure Container Apps Environment + App Scale-to-Zero (MCP + REST API)
resource acaEnv 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: '${baseName}-aca-env'
  location: location
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: logAnalytics.properties.customerId
        sharedKey: logAnalytics.listKeys().primarySharedKey
      }
    }
  }
}

resource mcpContainerApp 'Microsoft.App/containerApps@2024-03-01' = {
  name: '${baseName}-mcp-api'
  location: location
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    managedEnvironmentId: acaEnv.id
    configuration: {
      activeRevisionsMode: mcpActiveRevisionsMode
      ingress: {
        external: true
        targetPort: 8080
        transport: 'auto'
        allowInsecure: false
      }
    }
    template: {
      containers: [
        {
          name: 'mbc-mcp-api'
          image: containerImage
          resources: {
            cpu: json('0.25')
            memory: '0.5Gi'
          }
          env: [
            { name: 'NODE_ENV', value: 'production' }
            { name: 'HOST', value: '0.0.0.0' }
            { name: 'PORT', value: '8080' }
            { name: 'APPLICATIONINSIGHTS_CONNECTION_STRING', value: appInsights.properties.ConnectionString }
          ]
        }
      ]
      scale: {
        minReplicas: 0
        maxReplicas: 5
        rules: [
          {
            name: 'http-concurrency'
            http: {
              metadata: {
                concurrentRequests: '30'
              }
            }
          }
        ]
      }
    }
  }
}

// RBAC: Managed Identity do Container App pode puxar imagens do ACR e ler segredos/blobs
var acrPullRoleId = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '7f951dda-4ed3-4680-a7ca-43fe172d538d')
var kvSecretsUserRoleId = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '4633458b-17de-408a-b874-0445c86b69e6')
var storageBlobReaderRoleId = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '2a2b9908-6ea1-4ae2-8e65-a410df84e7d1')

resource acaAcrPull 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(acr.id, mcpContainerApp.id, acrPullRoleId)
  scope: acr
  properties: {
    roleDefinitionId: acrPullRoleId
    principalId: mcpContainerApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

resource acaKvSecretsUser 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(keyVault.id, mcpContainerApp.id, kvSecretsUserRoleId)
  scope: keyVault
  properties: {
    roleDefinitionId: kvSecretsUserRoleId
    principalId: mcpContainerApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

resource acaStorageReader 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(storage.id, mcpContainerApp.id, storageBlobReaderRoleId)
  scope: storage
  properties: {
    roleDefinitionId: storageBlobReaderRoleId
    principalId: mcpContainerApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

// 6. Azure Static Web App (Portal Web MBC + PWA + dist/mbc)
resource staticWebApp 'Microsoft.Web/staticSites@2023-12-01' = {
  name: '${baseName}-portal-swa'
  location: swaLocation
  sku: {
    name: swaSku
    tier: swaSku
  }
  properties: {}
}

// 7. FinOps Budget Alert mensal automático (proteção dos US$ 5k de crédito)
resource monthlyBudget 'Microsoft.Consumption/budgets@2023-05-01' = if (!empty(budgetAlertEmail)) {
  name: '${baseName}-monthly-budget'
  properties: {
    category: 'Cost'
    amount: monthlyBudgetUsd
    timeGrain: 'Monthly'
    timePeriod: {
      startDate: budgetStartDate
    }
    notifications: {
      actual_50: {
        enabled: true
        operator: 'GreaterThan'
        threshold: 50
        thresholdType: 'Actual'
        contactEmails: [budgetAlertEmail]
      }
      actual_80: {
        enabled: true
        operator: 'GreaterThan'
        threshold: 80
        thresholdType: 'Actual'
        contactEmails: [budgetAlertEmail]
      }
      forecast_100: {
        enabled: true
        operator: 'GreaterThan'
        threshold: 100
        thresholdType: 'Forecasted'
        contactEmails: [budgetAlertEmail]
      }
    }
  }
}

output portalStaticWebAppHost string = staticWebApp.properties.defaultHostname
output mcpApiFqdn string = mcpContainerApp.properties.configuration.ingress.fqdn
output acrLoginServer string = acr.properties.loginServer
output acrName string = acr.name
output containerAppName string = mcpContainerApp.name
output storageAccountName string = storage.name
output keyVaultName string = keyVault.name
