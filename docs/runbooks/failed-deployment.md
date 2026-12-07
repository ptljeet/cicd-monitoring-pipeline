# Runbook: Failed deployment / bad release

The GitHub Actions GCP workflow rolls back **automatically** if the smoke test fails. Use this page when that did not happen, or for Azure / Jenkins.

## Find the good version
- GitHub -> Actions -> last green **Deploy** run -> its commit SHA.

## Roll back
**GCP Cloud Run** (instant, traffic shift only):
```bash
gcloud run revisions list --service demo-api --region us-central1
gcloud run services update-traffic demo-api --region us-central1 --to-revisions REVISION_NAME=100
```
**Azure Container Apps** (single-revision mode: re-deploy the previous image tag):
```bash
az containerapp revision list -n demo-api -g demo-rg -o table
az containerapp update -n demo-api -g demo-rg --image YOURACR.azurecr.io/demo-api:<GOOD_SHA> --set-env-vars APP_VERSION=<GOOD_SHA>
```
**Any platform:** `git revert <bad-commit>` -> open a PR -> merge -> the pipeline redeploys.

## Verify
`curl https://<service>/health` shows the good SHA in `version`; error ratio and latency panels are back to normal.

## After
Open an issue for the root cause, add a test that would have caught it, update the PR checklist if a process gap was found.
