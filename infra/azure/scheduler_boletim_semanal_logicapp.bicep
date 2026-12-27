@description('Região do Logic App (padrão: brazilsouth)')
param location string = resourceGroup().location

@description('Nome do Logic App agendador do Boletim Semanal 5 Pilares')
param logicAppName string = 'mbcbr-prod-scheduler-boletim-semanal'

@description('Repositório GitHub no formato dono/repo')
param githubRepo string = 'ReiJr/brasil-economia'

@description('Arquivo de workflow no GitHub Actions')
param workflowFile string = 'boletim-semanal-mbc.yml'

@description('Branch alvo do dispatch')
param branchRef string = 'main'

@description('Publicar automaticamente nas redes sociais (padrão: false até aprovação da 1ª edição)')
param publicarRedesSociais string = 'false'

@secure()
@description('Token GitHub (Fine-Grained PAT com permissão Actions: Read and Write)')
param githubDispatchToken string

resource schedulerSemanalLogicApp 'Microsoft.Logic/workflows@2019-05-01' = {
  name: logicAppName
  location: location
  tags: {
    projeto: 'movimento-brasil-conhece'
    componente: 'agente-boletim-semanal-5-pilares'
    cadencia: 'sexta-18h-brt'
  }
  properties: {
    state: 'Enabled'
    definition: {
      '$schema': 'https://schema.management.azure.com/providers/Microsoft.Logic/schemas/2016-06-01/workflowdefinition.json#'
      contentVersion: '1.0.0.0'
      parameters: {
        githubToken: {
          type: 'SecureString'
        }
      }
      triggers: {
        Recorrencia_Sexta_18h_BRT: {
          type: 'Recurrence'
          recurrence: {
            frequency: 'Week'
            interval: 1
            timeZone: 'E. South America Standard Time'
            schedule: {
              weekDays: [
                'Friday'
              ]
              hours: [
                '18'
              ]
              minutes: [
                0
              ]
            }
          }
        }
      }
      actions: {
        Disparar_Boletim_Semanal_GitHub_Actions: {
          type: 'Http'
          runAfter: {}
          runtimeConfiguration: {
            secureData: {
              properties: [
                'inputs'
              ]
            }
          }
          inputs: {
            method: 'POST'
            uri: 'https://api.github.com/repos/${githubRepo}/actions/workflows/${workflowFile}/dispatches'
            headers: {
              Accept: 'application/vnd.github+json'
              Authorization: 'Bearer @{parameters(\'githubToken\')}'
              'X-GitHub-Api-Version': '2022-11-28'
              'User-Agent': 'MBC-Azure-Scheduler-Boletim-Semanal'
              'Content-Type': 'application/json'
            }
            body: {
              ref: branchRef
              inputs: {
                coletar_ao_vivo: 'true'
                usar_ia: 'true'
                publicar_redes_sociais: publicarRedesSociais
              }
            }
            retryPolicy: {
              type: 'exponential'
              count: 3
              interval: 'PT30S'
            }
          }
        }
      }
      outputs: {}
    }
    parameters: {
      githubToken: {
        value: githubDispatchToken
      }
    }
  }
}

output logicAppId string = schedulerSemanalLogicApp.id
output logicAppNameOut string = schedulerSemanalLogicApp.name
output scheduleSummary string = 'Toda Sexta-feira às 18:00 BRT (E. South America Standard Time)'
