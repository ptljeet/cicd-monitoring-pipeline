// Declarative pipeline for the same three services as the GitHub Actions workflows.
//   Test (in parallel, each in its own tool container) -> Build images -> [approval] -> Push & deploy -> Smoke test
// Needs on the Jenkins agent: Docker; plus gcloud (GCP) or az (Azure) for the deploy stages.
// Plugins: Docker Pipeline, Credentials Binding, JUnit, Timestamper.
// Credentials (Manage Jenkins -> Credentials):
//   gcp-sa-key        Secret file  - service account JSON (roles: run.admin, artifactregistry.writer, iam.serviceAccountUser)
//   azure-sp          Username/password - Azure service principal appId / password (tenant in AZURE_TENANT)
pipeline {
  agent any

  parameters {
    choice(name: 'DEPLOY_TARGET', choices: ['none', 'gcp', 'azure'], description: 'Where to deploy after a green build (main branch only)')
    booleanParam(name: 'REQUIRE_APPROVAL', defaultValue: true, description: 'Pause for a human to approve the deploy')
  }

  environment {
    PROJECT_ID   = 'your-gcp-project'
    REGION       = 'us-central1'
    AR_REPO      = 'apps'
    PREFIX       = 'demo'
    ACR_NAME     = 'youracrname'
    AZURE_RG     = 'demo-rg'
    AZURE_TENANT = 'your-tenant-id'
    TAG          = "${env.GIT_COMMIT ? env.GIT_COMMIT.take(7) : env.BUILD_NUMBER}"
    REGISTRY     = "${REGION}-docker.pkg.dev/${PROJECT_ID}/${AR_REPO}"
  }

  options {
    timestamps()
    timeout(time: 30, unit: 'MINUTES')
    disableConcurrentBuilds()
    buildDiscarder(logRotator(numToKeepStr: '20'))
  }

  stages {
    stage('Test') {
      parallel {
        stage('Node API') {
          agent { docker { image 'node:20-alpine' } }
          steps { dir('services/api') { sh 'npm install && npm test' } }
        }
        stage('React UI') {
          agent { docker { image 'node:20-alpine' } }
          steps { dir('services/web') { sh 'npm install && npm test && npm run build' } }
        }
        stage('Spring Boot') {
          agent { docker { image 'maven:3.9-eclipse-temurin-21' } }
          steps { dir('services/orders') { sh 'mvn -B verify' } }
          post { always { junit allowEmptyResults: true, testResults: 'services/orders/target/surefire-reports/*.xml' } }
        }
      }
    }

    stage('Build images') {
      steps {
        sh '''
          for s in api orders web; do
            docker build -t "$REGISTRY/$PREFIX-$s:$TAG" "services/$s"
          done
        '''
      }
    }

    stage('Approve deploy') {
      when { allOf { branch 'main'; expression { params.DEPLOY_TARGET != 'none' }; expression { params.REQUIRE_APPROVAL } } }
      steps { input message: "Deploy ${env.TAG} to ${params.DEPLOY_TARGET}?", ok: 'Deploy' }
    }

    stage('Deploy to GCP') {
      when { allOf { branch 'main'; expression { params.DEPLOY_TARGET == 'gcp' } } }
      steps {
        withCredentials([file(credentialsId: 'gcp-sa-key', variable: 'GCP_KEY')]) {
          sh '''
            gcloud auth activate-service-account --key-file="$GCP_KEY"
            gcloud config set project "$PROJECT_ID"
            gcloud auth configure-docker "${REGION}-docker.pkg.dev" --quiet

            for s in api orders web; do
              PREV=$(gcloud run services describe "$PREFIX-$s" --region "$REGION" --format='value(status.latestReadyRevisionName)' 2>/dev/null || true)
              echo "$PREV" > ".prev-$s"
              docker push "$REGISTRY/$PREFIX-$s:$TAG"
            done

            gcloud run deploy "$PREFIX-api" --image "$REGISTRY/$PREFIX-api:$TAG" --region "$REGION" --allow-unauthenticated --set-env-vars APP_VERSION=$TAG
            gcloud run deploy "$PREFIX-orders" --image "$REGISTRY/$PREFIX-orders:$TAG" --region "$REGION" --allow-unauthenticated --memory 512Mi --cpu-boost --set-env-vars APP_VERSION=$TAG

            API_URL=$(gcloud run services describe "$PREFIX-api" --region "$REGION" --format='value(status.url)')
            ORDERS_URL=$(gcloud run services describe "$PREFIX-orders" --region "$REGION" --format='value(status.url)')
            gcloud run deploy "$PREFIX-web" --image "$REGISTRY/$PREFIX-web:$TAG" --region "$REGION" --allow-unauthenticated \
              --set-env-vars "^|^APP_VERSION=$TAG|API_URL=$API_URL|ORDERS_URL=$ORDERS_URL"
          '''
        }
      }
    }

    stage('Deploy to Azure') {
      when { allOf { branch 'main'; expression { params.DEPLOY_TARGET == 'azure' } } }
      steps {
        withCredentials([usernamePassword(credentialsId: 'azure-sp', usernameVariable: 'AZ_USER', passwordVariable: 'AZ_PASS')]) {
          sh '''
            az login --service-principal -u "$AZ_USER" -p "$AZ_PASS" --tenant "$AZURE_TENANT" >/dev/null
            for s in api orders web; do az acr build --registry "$ACR_NAME" --image "demo-$s:$TAG" "services/$s"; done
            az containerapp update -n "$PREFIX-api"    -g "$AZURE_RG" --image "$ACR_NAME.azurecr.io/demo-api:$TAG"    --set-env-vars APP_VERSION=$TAG
            az containerapp update -n "$PREFIX-orders" -g "$AZURE_RG" --image "$ACR_NAME.azurecr.io/demo-orders:$TAG" --set-env-vars APP_VERSION=$TAG
            API=$(az containerapp show -n "$PREFIX-api"    -g "$AZURE_RG" --query properties.configuration.ingress.fqdn -o tsv)
            ORD=$(az containerapp show -n "$PREFIX-orders" -g "$AZURE_RG" --query properties.configuration.ingress.fqdn -o tsv)
            az containerapp update -n "$PREFIX-web" -g "$AZURE_RG" --image "$ACR_NAME.azurecr.io/demo-web:$TAG" \
              --set-env-vars APP_VERSION=$TAG API_URL=https://$API ORDERS_URL=https://$ORD
          '''
        }
      }
    }

    stage('Smoke test') {
      when { allOf { branch 'main'; expression { params.DEPLOY_TARGET != 'none' } } }
      steps {
        script {
          def urls = (params.DEPLOY_TARGET == 'gcp') ? sh(returnStdout: true, script: '''
              echo "$(gcloud run services describe $PREFIX-api --region $REGION --format='value(status.url)')/health"
              echo "$(gcloud run services describe $PREFIX-orders --region $REGION --format='value(status.url)')/api/ping"
            ''').trim().split('\n') : sh(returnStdout: true, script: '''
              echo "https://$(az containerapp show -n $PREFIX-api -g $AZURE_RG --query properties.configuration.ingress.fqdn -o tsv)/health"
              echo "https://$(az containerapp show -n $PREFIX-orders -g $AZURE_RG --query properties.configuration.ingress.fqdn -o tsv)/api/ping"
            ''').trim().split('\n')
          urls.each { u -> sh "curl --fail --silent --show-error --retry 5 --retry-delay 5 '${u}' | grep -q '${env.TAG}'" }
        }
      }
      post {
        failure {
          script {
            if (params.DEPLOY_TARGET == 'gcp') {
              sh '''
                for s in api orders web; do
                  PREV=$(cat ".prev-$s" 2>/dev/null || true)
                  [ -n "$PREV" ] && gcloud run services update-traffic "$PREFIX-$s" --region "$REGION" --to-revisions "$PREV=100" || true
                done
              '''
            }
          }
        }
      }
    }
  }

  post {
    always  { sh 'docker image prune -f || true' }
    failure { echo 'Pipeline failed - see the failing stage log. Rollback runbook: docs/runbooks/failed-deployment.md' }
  }
}
