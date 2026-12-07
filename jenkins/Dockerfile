# Optional local Jenkins to demo the Jenkinsfile (test + build stages run without any cloud account).
FROM jenkins/jenkins:lts-jdk17
USER root
RUN apt-get update && apt-get install -y --no-install-recommends docker.io curl && rm -rf /var/lib/apt/lists/*
USER jenkins
RUN jenkins-plugin-cli --plugins workflow-aggregator git docker-workflow credentials-binding junit timestamper pipeline-stage-view
