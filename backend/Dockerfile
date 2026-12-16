# syntax=docker/dockerfile:1

# ---- Build -------------------------------------------------------------------------------
FROM eclipse-temurin:21-jdk AS build
WORKDIR /workspace

COPY .mvn .mvn
COPY mvnw pom.xml ./
COPY src src

# The tests run in the CI, not here. The cache mount keeps the downloaded dependencies
# between builds on the same machine.
RUN --mount=type=cache,target=/root/.m2 \
    ./mvnw -B -q package -DskipTests \
    && cp target/*.jar app.jar

# ---- Run ---------------------------------------------------------------------------------
FROM eclipse-temurin:21-jre

# curl is only for the health check. The application runs as a user without privileges.
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system spring \
    && useradd --system --gid spring --no-create-home spring

WORKDIR /app
COPY --from=build /workspace/app.jar app.jar

USER spring
EXPOSE 8080

# The container has a memory limit (see deploy/docker-compose.prod.yml): the JVM sizes its heap
# as a percentage of it, and stops instead of limping along if it runs out of memory.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=70 -XX:+ExitOnOutOfMemoryError"

HEALTHCHECK --interval=15s --timeout=3s --start-period=90s --retries=5 \
    CMD curl -fsS http://localhost:8080/api/health || exit 1

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
