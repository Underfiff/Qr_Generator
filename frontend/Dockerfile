# Build frontend dulu, lalu sajikan hasil build statis.
# Pakai node:20-alpine supaya image kecil.
FROM node:20-alpine AS build
WORKDIR /app
# VITE_API_URL dipakai saat build (Vite menanamnya ke JS) — ini alamat
# yang dipakai BROWSER, jadi harus alamat yang bisa dijangkau browser,
# yaitu localhost:8000 di laptop yang sama.
ARG VITE_API_URL=http://localhost:8000
ENV VITE_API_URL=$VITE_API_URL
COPY package.json ./
RUN npm install
COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY --from=build /app/dist ./dist
EXPOSE 3000
# vite preview menyajikan hasil build di port 3000
CMD ["npx", "vite", "preview", "--host", "0.0.0.0", "--port", "3000"]
