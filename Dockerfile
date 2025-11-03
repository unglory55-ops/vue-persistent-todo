# ---------- builder: собираем статику ----------
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
# важный момент: для SPA используем generate
RUN npm run generate

# ---------- runner: nginx, раздаём .output/public ----------
FROM nginx:alpine AS runner
# удалим дефолтный конфиг и положим свой
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

# копируем сгенерированные файлы
COPY --from=builder /app/.output/public /usr/share/nginx/html

# приветствие в консоль
COPY docker-entrypoint.d/ /docker-entrypoint.d/
RUN chmod +x /docker-entrypoint.d/*

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
