# Imagem minimalista para Azure Container Apps (MCP Remoto + API REST MBC)
# Build a partir da raiz do repositório:
#   docker build -f portal_mbc/Dockerfile -t mbc-mcp-api:latest .
FROM node:24-alpine

WORKDIR /app

# Copia apenas o necessário para execução determinística somente-leitura
COPY PROTOCOLO_METODOLOGICO.md ./PROTOCOLO_METODOLOGICO.md
COPY transparencia/PROTOCOLO_TRANSPARENCIA.md ./transparencia/PROTOCOLO_TRANSPARENCIA.md
COPY transparencia/dados/processed/radar_emendas.sqlite ./transparencia/dados/processed/radar_emendas.sqlite
COPY legislativo/PROTOCOLO_LEGISLATIVO.md ./legislativo/PROTOCOLO_LEGISLATIVO.md
COPY legislativo/dados/processed/congresso.sqlite ./legislativo/dados/processed/congresso.sqlite
COPY escritor/PROTOCOLO_ESCRITOR.md ./escritor/PROTOCOLO_ESCRITOR.md
COPY pl_participativa/dados/processed/conteudo_participativo.json ./pl_participativa/dados/processed/conteudo_participativo.json
COPY meio_ambiente/dados/processed/conteudo_ambiental.json ./meio_ambiente/dados/processed/conteudo_ambiental.json
COPY portal_mbc/mcp ./portal_mbc/mcp
COPY dist/mbc ./dist/mbc

RUN chown -R node:node /app
USER node

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=8080

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 8080) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "portal_mbc/mcp/server.mjs", "--http", "--host", "0.0.0.0", "--port", "8080"]
