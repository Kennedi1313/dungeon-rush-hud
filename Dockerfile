FROM node:22-bookworm-slim AS web
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY shared/heroes/ /app/shared/heroes/
COPY frontend/ ./
ENV NEXT_PUBLIC_ONLINE=true
RUN npm run build

FROM eclipse-temurin:21-jdk AS server
WORKDIR /app/backend
COPY backend/ ./
COPY shared/heroes/ /app/shared/heroes/
COPY --from=web /app/frontend/out /app/frontend/out
RUN chmod +x gradlew && ./gradlew --no-daemon -Ponline test bootJar

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=server /app/backend/build/libs/dungeon-rush-online.jar game.jar
ENV PORT=8080 SPRING_PROFILES_ACTIVE=online
EXPOSE 8080
USER 10001
ENTRYPOINT ["java","-jar","game.jar"]
