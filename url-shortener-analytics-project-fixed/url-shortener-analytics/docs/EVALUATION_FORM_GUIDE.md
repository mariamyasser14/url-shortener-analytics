# SET 472 Evaluation Form — Student Completion Guide

Use the official instructor-provided evaluation PDF for submission. This guide maps the project evidence to the form; it is not an examiner-signed form.

## Section A — Team details

- Team number: [enter assigned team number]
- Project number and title: **10 — URL Shortener with Analytics**
- Cloud provider: **AWS**
- Public URL: [enter CloudFront FrontendUrl after deployment]
- Git repository link: [enter repository URL]
- Date of demo: [enter actual date]

Enter each actual team member's full name, student ID and actual role. Do not invent names or IDs.

## Section B — Requirements checklist

Mark Yes only after evidence exists:

1. Live deployment: public CloudFront URL opens the app.
2. Three or more services: show S3, CloudFront, API Gateway, Lambda, DynamoDB and Cognito.
3. Security: show Cognito authentication, HTTPS, DynamoDB encryption and scoped IAM roles.
4. Scalability: show serverless Lambda and actual k6 load-test results.
5. Monitoring: show CloudWatch dashboard and a working alarm.
6. Automation: show SAM infrastructure deployment; for CI/CD, show a successful GitHub Actions run.
7. Report: include architecture diagram, service/deployment model and cost estimate.

## Section C — Student self-mark (maximum 10)

| Criterion | Maximum | Evidence needed before awarding yourself full marks |
|---|---:|---|
| Working live deployment | 2 | Public URL and working main features |
| Use of cloud services | 1.5 | At least three integrated services |
| Security | 1.5 | Authentication, encryption and least-privilege IAM |
| Scalability and monitoring | 1.5 | Load test, dashboard and working alert |
| Automation | 1 | CI/CD or IaC deploys without manual resource setup |
| Report quality | 1.5 | Clear diagram, justified models and realistic cost |
| Demo and Q&A | 1 | Within 10 minutes; every member explains their work |
| Total | 10 | Self-mark honestly; examiner completes examiner fields |

Half marks are allowed. Leave examiner mark/comments blank.

## Section D — Individual contribution and Q&A

For each student, write their actual main contribution. The examiner records whether they answered Q&A and any individual adjustment.

Suggested responsibility areas: architecture/team coordination, frontend, Lambda/API, DynamoDB/analytics, security/deployment/testing. Adjust to the real team.

## Section E — Comments and signatures

Suggested strengths, only if true: serverless deployment; integrated AWS services; working URL generation and redirects; click analytics; monitored backend.

Areas to improve should describe real limitations discovered during testing.

The team leader signs their own row. Leave examiner signature and final mark for the examiner.
