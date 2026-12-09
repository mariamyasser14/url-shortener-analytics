#!/usr/bin/env bash
set -euo pipefail
STACK="${1:-set472-url-shortener}"
REGION="${AWS_REGION:-${AWS_DEFAULT_REGION:-us-east-1}}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

command -v aws >/dev/null || { echo "Install AWS CLI first."; exit 1; }
command -v sam >/dev/null || { echo "Install AWS SAM CLI first."; exit 1; }

aws sts get-caller-identity --region "$REGION" >/dev/null
sam build --template-file template.yaml
sam deploy --guided --template-file .aws-sam/build/template.yaml --stack-name "$STACK" --region "$REGION" --capabilities CAPABILITY_IAM --resolve-s3

OUTPUTS="$(aws cloudformation describe-stacks --stack-name "$STACK" --region "$REGION" --query 'Stacks[0].Outputs' --output json)"
API_URL="$(echo "$OUTPUTS" | python3 -c 'import json,sys; d=json.load(sys.stdin); print(next(x["OutputValue"] for x in d if x["OutputKey"]=="ApiUrl"))')"
POOL_ID="$(echo "$OUTPUTS" | python3 -c 'import json,sys; d=json.load(sys.stdin); print(next(x["OutputValue"] for x in d if x["OutputKey"]=="UserPoolId"))')"
CLIENT_ID="$(echo "$OUTPUTS" | python3 -c 'import json,sys; d=json.load(sys.stdin); print(next(x["OutputValue"] for x in d if x["OutputKey"]=="UserPoolClientId"))')"
BUCKET="$(echo "$OUTPUTS" | python3 -c 'import json,sys; d=json.load(sys.stdin); print(next(x["OutputValue"] for x in d if x["OutputKey"]=="FrontendBucketName"))')"
DIST_ID="$(echo "$OUTPUTS" | python3 -c 'import json,sys; d=json.load(sys.stdin); print(next(x["OutputValue"] for x in d if x["OutputKey"]=="CloudFrontDistributionId"))')"
FRONTEND_URL="$(echo "$OUTPUTS" | python3 -c 'import json,sys; d=json.load(sys.stdin); print(next(x["OutputValue"] for x in d if x["OutputKey"]=="FrontendUrl"))')"

cat > frontend/config.js <<EOF
window.APP_CONFIG = {
  apiUrl: "$API_URL",
  region: "$REGION",
  userPoolId: "$POOL_ID",
  clientId: "$CLIENT_ID"
};
EOF
aws s3 sync frontend/ "s3://$BUCKET" --delete --region "$REGION"
aws cloudfront create-invalidation --distribution-id "$DIST_ID" --paths "/*" --region "$REGION" >/dev/null
echo
echo "Deployment complete."
echo "Frontend: $FRONTEND_URL"
echo "API:      $API_URL"
echo "Cognito User Pool: $POOL_ID"
echo "Cognito App Client: $CLIENT_ID"
echo "IMPORTANT: Verify/confirm new users in Cognito unless you configure an email verification workflow."
