# Finaliza a vinculação de domínio customizado + HTTPS gratuito para brasilconhece.com.br
# Execute após a janela de delegação DNS (~2h) do Registro.br.
$ErrorActionPreference = 'Stop'

$az = 'C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin\az.cmd'
$rg = 'rg-mbc-prod'
$domain = 'brasilconhece.com.br'
$swaName = 'mbcbr-prod-portal-swa'
$acaName = 'mbcbr-prod-mcp-api'
$acaEnvName = 'mbcbr-prod-aca-env'

Write-Host '1) Verificando propagação NS no DNS público (8.8.8.8)...'
$nsList = (Resolve-DnsName -Name $domain -Type NS -Server 8.8.8.8 -ErrorAction Stop | Select-Object -ExpandProperty NameHost)
Write-Host ("   NS atuais: " + ($nsList -join ', '))
if (-not ($nsList | Where-Object { $_ -like '*azure-dns*' })) {
  throw 'Os servidores DNS do Azure ainda não propagaram no Registro.br. Aguarde mais alguns minutos e tente novamente.'
}

Write-Host "2) Validando raiz ($domain) e vinculando www.$domain no Azure Static Web Apps..."
& $az staticwebapp hostname set --name $swaName --resource-group $rg --hostname "www.$domain" --only-show-errors | Out-Null
& $az staticwebapp hostname list --name $swaName --resource-group $rg --query "[].{domain:name, status:status}" -o table

Write-Host "3) Vinculando api.$domain no Azure Container Apps com Managed Certificate HTTPS..."
$existingAcaHost = (& $az containerapp hostname list --name $acaName --resource-group $rg --query "[?name=='api.$domain'].name" -o tsv)
if (-not $existingAcaHost) {
  & $az containerapp hostname add --name $acaName --resource-group $rg --hostname "api.$domain" --only-show-errors | Out-Null
}
& $az containerapp hostname bind `
  --name $acaName `
  --resource-group $rg `
  --hostname "api.$domain" `
  --environment $acaEnvName `
  --validation-method CNAME `
  --only-show-errors | Out-Null

Write-Host '4) Validando endpoints HTTPS finais...'
foreach ($url in @("https://$domain/", "https://www.$domain/", "https://api.$domain/health")) {
  $r = Invoke-WebRequest -Uri $url -UseBasicParsing
  Write-Host ("   HTTP " + $r.StatusCode + " -> " + $url)
}
Write-Host 'Concluído! Portal e MCP/API ativos em brasilconhece.com.br com HTTPS.'
