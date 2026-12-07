#!/usr/bin/env bash
# One-time Azure setup: resource group, ACR, Container Apps environment (with Log Analytics),
# a managed identity that can pull from ACR, three Container Apps, and a GitHub OIDC app registration.
# Usage: ACR_NAME=myuniqueacr GITHUB_REPO=ptljeet/cicd-monitoring-pipeline ./scripts/bootstrap-azure.sh
set -euo pipefail
: "${ACR_NAME:?set ACR_NAME (globally unique, lowercase letters/digits)}" "${GITHUB_REPO:?set GITHUB_REPO (ptljeet/cicd-monitoring-pipeline)}"
RG="${RG:-demo-rg}"; LOC="${LOC:-eastus}"; PREFIX="${APP_PREFIX:-demo}"; ENV_NAME="${PREFIX}-env"
cd "$(dirname "$0")/.."

az extension add --name containerapp --upgrade -y >/dev/null
az provider register --namespace Microsoft.App --wait >/dev/null
az provider register --namespace Microsoft.OperationalInsights --wait >/dev/null

az group create -n "$RG" -l "$LOC" >/dev/null
az acr create -n "$ACR_NAME" -g "$RG" --sku Basic >/dev/null
az containerapp env create -n "$ENV_NAME" -g "$RG" -l "$LOC" >/dev/null   # also creates a Log Analytics workspace

# Identity the apps use to pull images (no registry passwords anywhere).
ID_ID=$(az identity create -n "${PREFIX}-pull" -g "$RG" --query id -o tsv)
ID_PRINCIPAL=$(az identity show --ids "$ID_ID" --query principalId -o tsv)
ACR_ID=$(az acr show -n "$ACR_NAME" --query id -o tsv)
az role assignment create --assignee-object-id "$ID_PRINCIPAL" --assignee-principal-type ServicePrincipal \
  --role AcrPull --scope "$ACR_ID" >/dev/null
sleep 30   # let the role assignment propagate

# Build the first images in ACR so the apps can be created from real images.
for s in api orders web; do az acr build -r "$ACR_NAME" -t "demo-${s}:bootstrap" "services/${s}"; done

create_app () {  # name image cpu memory
  az containerapp create -n "$1" -g "$RG" --environment "$ENV_NAME" --image "$2" \
    --target-port 8080 --ingress external --min-replicas 1 --max-replicas 3 \
    --cpu "$3" --memory "$4" \
    --user-assigned "$ID_ID" --registry-server "${ACR_NAME}.azurecr.io" --registry-identity "$ID_ID" >/dev/null
}
create_app "${PREFIX}-api"    "${ACR_NAME}.azurecr.io/demo-api:bootstrap"    0.25 0.5Gi
create_app "${PREFIX}-orders" "${ACR_NAME}.azurecr.io/demo-orders:bootstrap" 0.5  1.0Gi
create_app "${PREFIX}-web"    "${ACR_NAME}.azurecr.io/demo-web:bootstrap"    0.25 0.5Gi

# GitHub Actions -> Azure with OIDC (federated credential, no client secret).
SUB_ID=$(az account show --query id -o tsv); TENANT_ID=$(az account show --query tenantId -o tsv)
APP_ID=$(az ad app create --display-name "${PREFIX}-github-deployer" --query appId -o tsv)
az ad sp create --id "$APP_ID" >/dev/null
az ad app federated-credential create --id "$APP_ID" --parameters "{
  \"name\": \"github-main\", \"issuer\": \"https://token.actions.githubusercontent.com\",
  \"subject\": \"repo:${GITHUB_REPO}:environment:production-azure\", \"audiences\": [\"api://AzureADTokenExchange\"] }" >/dev/null
RG_ID=$(az group show -n "$RG" --query id -o tsv)
az role assignment create --assignee "$APP_ID" --role Contributor --scope "$RG_ID" >/dev/null
az role assignment create --assignee "$APP_ID" --role AcrPush --scope "$ACR_ID" >/dev/null

cat <<OUT

Add these as GitHub repository SECRETS:
  AZURE_CLIENT_ID       = ${APP_ID}
  AZURE_TENANT_ID       = ${TENANT_ID}
  AZURE_SUBSCRIPTION_ID = ${SUB_ID}
and these as repository VARIABLES:
  AZURE_ACR_NAME       = ${ACR_NAME}
  AZURE_RESOURCE_GROUP = ${RG}
  AZURE_APP_PREFIX     = ${PREFIX}
(The federated credential is tied to the GitHub *environment* named production-azure - create it in repo Settings -> Environments.)
OUT
