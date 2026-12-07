#!/usr/bin/env bash
# Deleting the resource group removes the apps, ACR, environment and Log Analytics workspace.
set -euo pipefail
az group delete -n "${RG:-demo-rg}" --yes --no-wait
echo "Deletion started. Also remove the Entra app registration '<prefix>-github-deployer' if you created it."
