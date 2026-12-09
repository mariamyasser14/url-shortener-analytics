#!/usr/bin/env bash
set -euo pipefail
STACK="${1:-set472-url-shortener}"
REGION="${AWS_REGION:-${AWS_DEFAULT_REGION:-us-east-1}}"
echo "This deletes the stack and its DynamoDB data: $STACK in $REGION"
read -r -p "Type DELETE to continue: " CONFIRM
[[ "$CONFIRM" == "DELETE" ]] || exit 1

BUCKET="$(aws cloudformation describe-stacks --stack-name "$STACK" --region "$REGION" --query "Stacks[0].Outputs[?OutputKey=='FrontendBucketName'].OutputValue | [0]" --output text 2>/dev/null || true)"
if [[ -n "$BUCKET" && "$BUCKET" != "None" ]]; then
  echo "Emptying frontend bucket $BUCKET so CloudFormation can delete it..."
  aws s3 rm "s3://$BUCKET" --recursive --region "$REGION"
fi

aws cloudformation delete-stack --stack-name "$STACK" --region "$REGION"
aws cloudformation wait stack-delete-complete --stack-name "$STACK" --region "$REGION"
echo "Stack deleted."
