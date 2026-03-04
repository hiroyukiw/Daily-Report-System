# ============================================
# 営業日報システム - デプロイコマンド
# ============================================

PROJECT_ID   := daily-report-system
REGION       := asia-northeast1
SERVICE_NAME := daily-report-system
REPOSITORY   := daily-report-system
IMAGE_NAME   := app
IMAGE_TAG    := latest
IMAGE_URI    := $(REGION)-docker.pkg.dev/$(PROJECT_ID)/$(REPOSITORY)/$(IMAGE_NAME)

# ---- GCPプロジェクト初期セットアップ ----

.PHONY: gcp-init
gcp-init: ## GCPプロジェクトの初期設定（初回のみ）
	gcloud projects create $(PROJECT_ID) --name="営業日報システム" || true
	gcloud config set project $(PROJECT_ID)
	gcloud services enable \
		run.googleapis.com \
		artifactregistry.googleapis.com \
		cloudbuild.googleapis.com
	gcloud artifacts repositories create $(REPOSITORY) \
		--repository-format=docker \
		--location=$(REGION) \
		--description="Daily Report System Docker images" || true

# ---- Docker ----

.PHONY: docker-build
docker-build: ## Dockerイメージをビルド
	docker build -t $(IMAGE_URI):$(IMAGE_TAG) .

.PHONY: docker-run
docker-run: ## Dockerイメージをローカルで実行
	docker run --rm -p 3000:3000 --env-file .env $(IMAGE_URI):$(IMAGE_TAG)

# ---- デプロイ ----

.PHONY: docker-push
docker-push: ## Artifact Registryにイメージをプッシュ
	gcloud auth configure-docker $(REGION)-docker.pkg.dev --quiet
	docker push $(IMAGE_URI):$(IMAGE_TAG)

.PHONY: deploy
deploy: docker-build docker-push ## Cloud Runにデプロイ（ビルド→プッシュ→デプロイ）
	gcloud run deploy $(SERVICE_NAME) \
		--image=$(IMAGE_URI):$(IMAGE_TAG) \
		--region=$(REGION) \
		--platform=managed \
		--allow-unauthenticated \
		--port=3000 \
		--memory=512Mi \
		--cpu=1 \
		--min-instances=0 \
		--max-instances=3

# ---- CI/CD用 Workload Identity Federation セットアップ ----

.PHONY: setup-wif
setup-wif: ## GitHub Actions用のWorkload Identity Federationを設定
	@echo "=== サービスアカウント作成 ==="
	gcloud iam service-accounts create github-actions \
		--display-name="GitHub Actions" \
		--project=$(PROJECT_ID) || true
	@echo ""
	@echo "=== 権限付与 ==="
	gcloud projects add-iam-policy-binding $(PROJECT_ID) \
		--member="serviceAccount:github-actions@$(PROJECT_ID).iam.gserviceaccount.com" \
		--role="roles/run.admin"
	gcloud projects add-iam-policy-binding $(PROJECT_ID) \
		--member="serviceAccount:github-actions@$(PROJECT_ID).iam.gserviceaccount.com" \
		--role="roles/artifactregistry.writer"
	gcloud projects add-iam-policy-binding $(PROJECT_ID) \
		--member="serviceAccount:github-actions@$(PROJECT_ID).iam.gserviceaccount.com" \
		--role="roles/iam.serviceAccountUser"
	@echo ""
	@echo "=== Workload Identity Pool 作成 ==="
	gcloud iam workload-identity-pools create "github-pool" \
		--location="global" \
		--display-name="GitHub Actions Pool" \
		--project=$(PROJECT_ID) || true
	@echo ""
	@echo "=== Workload Identity Provider 作成 ==="
	@echo "※ GITHUB_OWNER を自分のGitHubユーザー名/Org名に置き換えてください"
	@echo "  make setup-wif-provider GITHUB_OWNER=your-github-username GITHUB_REPO=Daily-Report-System"

GITHUB_OWNER ?= your-github-username
GITHUB_REPO  ?= Daily-Report-System

.PHONY: setup-wif-provider
setup-wif-provider: ## WIF Provider作成（GITHUB_OWNER, GITHUB_REPO を指定）
	gcloud iam workload-identity-pools providers create-oidc "github-provider" \
		--location="global" \
		--workload-identity-pool="github-pool" \
		--display-name="GitHub Provider" \
		--attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
		--attribute-condition="assertion.repository=='$(GITHUB_OWNER)/$(GITHUB_REPO)'" \
		--issuer-uri="https://token.actions.githubusercontent.com" \
		--project=$(PROJECT_ID) || true
	gcloud iam service-accounts add-iam-policy-binding \
		github-actions@$(PROJECT_ID).iam.gserviceaccount.com \
		--role="roles/iam.workloadIdentityUser" \
		--member="principalSet://iam.googleapis.com/projects/$$(gcloud projects describe $(PROJECT_ID) --format='value(projectNumber)')/locations/global/workloadIdentityPools/github-pool/attribute.repository/$(GITHUB_OWNER)/$(GITHUB_REPO)" \
		--project=$(PROJECT_ID)
	@echo ""
	@echo "=== GitHub Secrets に設定する値 ==="
	@echo "WIF_PROVIDER: projects/$$(gcloud projects describe $(PROJECT_ID) --format='value(projectNumber)')/locations/global/workloadIdentityPools/github-pool/providers/github-provider"
	@echo "WIF_SERVICE_ACCOUNT: github-actions@$(PROJECT_ID).iam.gserviceaccount.com"

# ---- ユーティリティ ----

.PHONY: logs
logs: ## Cloud Runのログを表示
	gcloud run services logs read $(SERVICE_NAME) --region=$(REGION) --limit=50

.PHONY: describe
describe: ## Cloud Runサービスの状態を表示
	gcloud run services describe $(SERVICE_NAME) --region=$(REGION)

.PHONY: help
help: ## コマンド一覧を表示
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

.DEFAULT_GOAL := help
