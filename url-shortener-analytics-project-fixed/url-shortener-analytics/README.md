# LinkMetrics — URL Shortener with Analytics (SET 472)

A serverless URL shortener built for the SET 472 Cloud Computing team project.

## Features

- Cognito sign-up/sign-in
- Short URL generation and redirection
- Per-user link management
- Click tracking and per-link analytics
- DynamoDB storage
- Per-user creation rate limit and redirect IP rate limit
- CloudWatch dashboard and Lambda error alarm
- S3 + CloudFront frontend hosting
- AWS SAM infrastructure as code

## AWS architecture

- Amazon S3: private static frontend origin
- Amazon CloudFront: HTTPS content delivery with Origin Access Control
- Amazon API Gateway HTTP API: backend API
- AWS Lambda: serverless application functions
- Amazon DynamoDB: links, click events and rate-limit counters
- Amazon Cognito: authentication and JWT authorization
- Amazon CloudWatch: dashboard, logs, metrics and alarm
- AWS IAM: execution roles with table-scoped access

## Important project notes

1. This is a student-project starter implementation. Test it in your own AWS account before the demonstration.
3. The redirect rate limit uses the request source IP. API Gateway's source IP is not an authenticated identity; this is an approximate abuse-control mechanism, not a substitute for AWS WAF.
4. Click metadata is limited to timestamp, referrer, user-agent and country header when available. Do not store raw IP addresses. Country may remain Unknown unless the request passes through a service that supplies the CloudFront viewer-country header.
5. The analytics endpoint currently reads up to 500 recent events for one link. It is suitable for a small class demo, not high-volume analytics.
6. Cognito email verification may require a configured email sender. For a controlled demo, an administrator can confirm test users in the Cognito console.
7. AWS charges may apply. Use the AWS Pricing Calculator, enable a billing budget/alert, and delete resources after grading.

## Prerequisites

- An AWS account with permission to create CloudFormation, Lambda, API Gateway, DynamoDB, Cognito, S3, CloudFront, IAM and CloudWatch resources.
- AWS CLI v2 configured with credentials.
- AWS SAM CLI.
- Python 3.
- A terminal (PowerShell, macOS Terminal, or Linux shell).

Check your credentials:

```bash
aws sts get-caller-identity
aws configure get region
sam --version
```

Choose a region supported by all required services. `us-east-1` is used in the examples below.

## Deploy to AWS

### 1. Extract and enter the project folder

```bash
unzip url-shortener-analytics.zip
cd url-shortener-analytics
```

### 2. Configure AWS CLI

```bash
aws configure
```

Enter your access key, secret key, preferred region (for example `us-east-1`) and output format (`json`). Never put credentials in this repository or share them.

### 3. Build and deploy

On macOS/Linux/Git Bash:

```bash
chmod +x scripts/deploy.sh
AWS_REGION=us-east-1 ./scripts/deploy.sh set472-url-shortener
```

On Windows PowerShell, run the commands manually:

```powershell
sam build --template-file template.yaml
sam deploy --guided --template-file .aws-sam/build/template.yaml --stack-name set472-url-shortener --region us-east-1 --capabilities CAPABILITY_IAM --resolve-s3
```

Accept the defaults in the guided prompts, and allow SAM to save the configuration. After deployment, retrieve stack outputs:

```powershell
aws cloudformation describe-stacks --stack-name set472-url-shortener --region us-east-1 --query "Stacks[0].Outputs"
```

### 4. Configure frontend

Copy the values from CloudFormation outputs into `frontend/config.js`:

```javascript
window.APP_CONFIG = {
  apiUrl: "https://YOUR_API_ID.execute-api.us-east-1.amazonaws.com",
  region: "us-east-1",
  userPoolId: "us-east-1_XXXXXXXXX",
  clientId: "YOUR_COGNITO_APP_CLIENT_ID"
};
```

Upload frontend files:

```bash
aws s3 sync frontend/ s3://YOUR_FRONTEND_BUCKET --delete --region us-east-1
```

Invalidate CloudFront cache:

```bash
aws cloudfront create-invalidation --distribution-id YOUR_DISTRIBUTION_ID --paths "/*"
```

Open the `FrontendUrl` CloudFormation output.

### 5. Create a test account

Use Create account in the app. If email verification is not configured, open AWS Console → Cognito → User pools → the deployed user pool → Users, select the test user and confirm the account. Then sign in.

### 6. Test the main functions

- Sign in.
- Paste a valid HTTPS URL and shorten it.
- Copy/open the generated short link in a private browser window.
- Return to the dashboard and refresh.
- Open Analytics for the link.
- Delete a test link.
- Try repeated requests to observe the configured rate limit.

### 7. Verify monitoring

AWS Console → CloudWatch → Dashboards → `set472-url-shortener-dashboard`.

AWS Console → CloudWatch → Alarms → `set472-url-shortener-create-url-errors`.

Trigger a harmless test error only in a controlled test environment if you need to demonstrate the alarm. Do not create production errors unnecessarily.

### 8. Load test

Install k6 and run a controlled test against your API. Start with a low request rate and increase gradually. The public redirect route is `/r/{code}`. For authenticated endpoints, obtain a Cognito ID token and pass it as a Bearer token.

Example unauthenticated redirect smoke test:

```javascript
// save as loadtest.js
import http from "k6/http";
import { check, sleep } from "k6";
export const options = { vus: 5, duration: "30s" };
export default function () {
  const res = http.get(`${__ENV.API_URL}/r/${__ENV.SHORT_CODE}`, { redirects: 0 });
  check(res, { "redirect or not found": (r) => r.status === 302 || r.status === 404 });
  sleep(1);
}
```

Run:

```bash
k6 run -e API_URL=https://YOUR_API_ID.execute-api.us-east-1.amazonaws.com -e SHORT_CODE=YOUR_CODE loadtest.js
```

Save actual k6 output and CloudWatch screenshots for the report. Do not claim load-test results before running the test.

## GitHub repository

```bash
git init
git add .
git commit -m "Initial SET 472 URL shortener"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Do not commit AWS credentials, generated secrets, or `frontend/config.js` if you prefer to keep deployment identifiers out of the repo. The config contains public Cognito identifiers, not secret keys, but `.gitignore` excludes it to keep each deployment configured separately.

## GitHub Actions CI/CD (optional next step)

The project includes SAM infrastructure as code. For CI/CD, configure GitHub Actions with an AWS IAM OIDC role and least-privilege permissions. Do not store long-lived AWS access keys in the repository. A workflow should run tests, `sam build`, `sam deploy`, then sync the frontend and invalidate CloudFront. Add this after the first successful manual deployment so the baseline works.

## Cleanup after grading

Run:

```bash
AWS_REGION=us-east-1 ./scripts/destroy.sh set472-url-shortener
```

This deletes the CloudFormation stack and DynamoDB data. Confirm the stack is fully deleted in CloudFormation. Review S3 bucket contents and any separately created resources. Keep billing alerts enabled.

## Report evidence checklist

- Architecture diagram
- Screenshot of public frontend
- Screenshot of Cognito login
- Screenshot of generated short URL and redirect
- Screenshot of analytics
- Screenshot of AWS services in CloudFormation
- CloudWatch dashboard and alarm
- Load-test output and corresponding CloudWatch metrics
- SAM template and deployment evidence
- AWS Pricing Calculator estimate
- Team contributions and demo/Q&A preparation

## Known limitations to improve before final grading

- Add automated backend unit tests.
- Add a GitHub Actions OIDC deployment workflow.
- Add pagination to the links list and analytics.
- Add a confirmation-code screen for Cognito email verification.
- Consider AWS WAF if you choose API Gateway REST API or put the API behind a supported CloudFront architecture; this starter uses DynamoDB-backed Lambda rate limiting.
