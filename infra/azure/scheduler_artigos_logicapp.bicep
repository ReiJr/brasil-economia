@description('Região do Logic App (padrão: brazilsouth)')
param location string = resourceGroup().location

@description('Nome do Logic App agendador editorial do MBC')
param logicAppName string = 'mbcbr-prod-scheduler-artigos'

@description('Repositório GitHub no formato dono/repo')
param githubRepo string = 'ReiJr/brasil-economia'

@description('Arquivo de workflow no GitHub Actions')
param workflowFile string = 'deploy-mbc-azure.yml'

@description('Branch alvo do dispatch')
param branchRef string = 'main'

@secure()
@description('Token GitHub (Fine-Grained PAT com permissão Actions: Read and Write) usado apenas no cabeçalho seguro Authorization')
param githubDispatchToken string

resource schedulerLogicApp 'Microsoft.Logic/workflows@2019-05-01' = {
  name: logicAppName
  location: location
  tags: {
    projeto: 'movimento-brasil-conhece'
    componente: 'agente-04-scheduler-editorial'
    cadencia: 'seg-qua-sex-08h-brt'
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
        Recorrencia_Seg_Qua_Sex_08h_BRT: {
          type: 'Recurrence'
          recurrence: {
            frequency: 'Week'
            interval: 1
            timeZone: 'E. South America Standard Time'
            schedule: {
              weekDays: [
                'Monday'
                'Wednesday'
                'Friday'
              ]
              hours: [
                '8'
              ]
              minutes: [
                0
              ]
            }
          }
        }
      }
      actions: {
        Disparar_Agente_04_GitHub_Actions: {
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
              'User-Agent': 'MBC-Azure-Scheduler-Agente-04'
              'Content-Type': 'application/json'
            }
            body: {
              ref: branchRef
              inputs: {
                coletar_congresso_ao_vivo: 'true'
                gerar_reels: 'true'
                publicar_redes_sociais: 'publicar'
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

output logicAppId string = schedulerLogicApp.id
output logicAppNameOut string = schedulerLogicApp.name
output scheduleSummary string = 'Segunda, Quarta e Sexta às 08:00 BRT (E. South America Standard Time)'
