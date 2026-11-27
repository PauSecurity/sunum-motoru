FROM node:22-slim AS derle
WORKDIR /app
COPY . .
RUN npm ci && npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    NUXT_DERSLER_KLASORU=/app/dersler
COPY --from=derle /app/.output ./.output
# Volume bağlanmazsa imajdaki dersler kullanılır.
COPY dersler ./dersler
EXPOSE 3000
USER node
CMD ["node", ".output/server/index.mjs"]
