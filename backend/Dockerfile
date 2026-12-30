# Image du backend Spring Boot, pour l'héberger en ligne (Render, Railway, Koyeb…)
# Étape 1 : compilation avec Maven
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q dependency:go-offline
COPY src ./src
RUN mvn -q -DskipTests package

# Étape 2 : exécution (image légère, Java 17)
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/satisfaction-citoyen-1.0.0.jar app.jar
# L'hébergeur fournit PORT ; l'application l'utilise (voir application.properties)
EXPOSE 8090
# Mémoire limitée pour tenir dans les offres gratuites (512 Mo)
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=70", "-XX:+UseSerialGC", "-Xss512k", "-jar", "app.jar"]
