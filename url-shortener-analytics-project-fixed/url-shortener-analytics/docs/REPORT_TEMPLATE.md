# SET 472 Team Project Report
## URL Shortener with Analytics

> Replace every bracketed placeholder with verified project information. Do not claim a feature, test result, cost, or deployment is complete until you have evidence.

## Cover page
- Course: Cloud Computing (SET 472)
- Project number: 10
- Project title: URL Shortener with Analytics
- Instructor: Dr. Cherry Aly
- Cloud provider: Amazon Web Services (AWS)
- Team number: [team number]
- Team members and student IDs: [actual details]
- Demo date: [date]

## 1. Introduction and problem statement
Long URLs are difficult to share, remember and manage. This project provides a cloud-hosted service that creates short links and records link activity so users can understand usage.

### Objectives
- Create unique short links from valid HTTP/HTTPS URLs.
- Redirect visitors to original destinations.
- Authenticate link owners.
- Record click events and show per-link analytics.
- Apply rate limiting and monitor backend health.
- Deploy using AWS managed and serverless services.

### Target users
[Describe the actual target users and use cases.]

## 2. Requirements
### Functional requirements
1. User registration and sign-in.
2. Create and list a user's short links.
3. Redirect short codes to original URLs.
4. Track click timestamps and available request metadata.
5. Show overview and per-link analytics.
6. Delete a user's own link.
7. Reject excessive requests.

### Non-functional requirements
- HTTPS for public access.
- Encryption at rest for DynamoDB tables and S3.
- Least-privilege IAM.
- Serverless scaling.
- Monitoring and alerting.
- Repeatable deployment using AWS SAM.

## 3. Architecture
Insert the architecture diagram from the README or the SAM template architecture. Explain the request flow:
1. Browser loads frontend from CloudFront, backed by private S3 origin.
2. Cognito authenticates the user and issues JWT tokens.
3. Browser calls API Gateway with the token.
4. API Gateway invokes Lambda functions.
5. Lambda reads/writes DynamoDB.
6. Redirect endpoint records a click and returns HTTP 302.
7. CloudWatch collects logs and metrics and evaluates the alarm.

## 4. Cloud services and service/deployment models
| Service | Role |
|---|---|
| S3 | Private frontend object storage |
| CloudFront | HTTPS content delivery |
| API Gateway | Managed HTTP API |
| Lambda | Serverless backend compute |
| DynamoDB | Managed NoSQL data storage |
| Cognito | User authentication and JWT |
| CloudWatch | Metrics, logs, dashboard and alarm |
| IAM | Least-privilege permissions |

Service model: FaaS for Lambda; managed PaaS capabilities for API Gateway, DynamoDB and Cognito; object storage/CDN as managed cloud services.

Deployment model: public cloud on AWS. Explain that frontend and API are internet-accessible while S3 blocks public access and is read through CloudFront Origin Access Control.

## 5. Implementation
Describe frontend pages, API endpoints, Lambda handlers, DynamoDB tables and code generation. Include screenshots of the deployed app and successful URL creation.

## 6. Security
Document Cognito authentication, JWT-protected routes, HTTPS, DynamoDB/S3 encryption, IAM execution policies and rate-limit behavior. Explain which route is intentionally public (short-link redirect). Never include credentials or secret keys.

## 7. Scalability and testing
Record test environment, k6 version, request duration, virtual users, duration, request count, error rate, average and p95 latency. Insert actual k6 output and matching CloudWatch metrics. Do not invent results.

| Test run | Virtual users | Duration | Requests | Error rate | p95 latency |
|---|---:|---:|---:|---:|---:|
| [run 1] | [actual] | [actual] | [actual] | [actual] | [actual] |

Explain Lambda concurrency and DynamoDB on-demand capacity. State observed limits and bottlenecks.

## 8. Monitoring and automation
Include CloudWatch dashboard screenshot, alarm configuration and alarm state evidence. Explain AWS SAM as Infrastructure as Code and show deployment command/output. If a GitHub Actions pipeline is added, include a successful run screenshot.

## 9. Monthly cost estimate
Use the AWS Pricing Calculator for the selected region and measured/assumed monthly traffic. Include request counts, Lambda duration/memory, DynamoDB reads/writes/storage, S3 storage/requests, CloudFront data transfer, and any other billable resources.

| Service | Usage assumption | Monthly estimate |
|---|---|---:|
| Lambda | [requests, memory, duration] | [calculator result] |
| API Gateway | [requests] | [calculator result] |
| DynamoDB | [reads, writes, storage] | [calculator result] |
| S3 | [storage and requests] | [calculator result] |
| CloudFront | [data transfer and requests] | [calculator result] |
| Cognito / CloudWatch | [usage] | [calculator result] |
| **Total** | | **[sum]** |

Explain free-tier/student-credit assumptions and cost-control actions. The calculator result is not guaranteed billing.

## 10. Challenges, lessons learned and future work
[Describe actual challenges, resolutions and lessons.] Potential future improvements include custom domains, short-code expiration, pagination, richer charts, bot filtering, WAF integration and a dedicated analytics pipeline.

## 11. Team contributions
| Member | Actual contribution | Evidence |
|---|---|---|
| [name] | [work completed] | [files/screenshots/commit] |

## References
- AWS documentation for services actually used.
- AWS Pricing Calculator estimate.
- Course project brief and evaluation form.
