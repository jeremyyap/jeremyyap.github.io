# Recipes run in /bin/sh, so load .env with "." rather than "source".
.PHONY: plan apply

plan:
	. ./.env && terraform -chdir=terraform plan

apply:
	. ./.env && terraform -chdir=terraform apply
