# ---- build stage: Maven + JDK ----
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
RUN mvn -B -q dependency:go-offline     # cached layer until pom.xml changes
COPY src ./src
RUN mvn -B -q package -DskipTests       # tests already ran in CI

# ---- runtime stage: JRE only, non-root ----
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
COPY --from=build /build/target/orders-service.jar app.jar
ENV PORT=8080 \
    SPRING_PROFILES_ACTIVE=cloud \
    JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75"
EXPOSE 8080
USER app
ENTRYPOINT ["java", "-jar", "app.jar"]
