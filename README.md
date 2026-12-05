# Kubernetes Microservices

A containerized Node.js microservices application deployed on a local Kubernetes cluster using Minikube. An API gateway routes requests to User, Product and Order services through Kubernetes ClusterIP service discovery.

## Architecture

```mermaid
flowchart TD
    C[Client] -->|Port-forward 3003| G[Gateway Service :3003]
    G -->|/users| U[User Service :3000]
    G -->|/products| P[Product Service :3001]
    G -->|/orders| O[Order Service :3002]
```

Each service runs in its own Deployment with one replica and a dedicated ClusterIP Service. The gateway uses configurable upstream URLs and logs downstream HTTP responses.

## Technology stack

Node.js 24, Express, Axios, Docker, Kubernetes, Minikube and Git.

## Repository structure

```text
Microservices/
  gateway-service/    # Application, package.json, Dockerfile, .dockerignore
  order-service/
  product-service/
  user-service/
submission/
  deployments/       # Four Deployment manifests
  services/          # Four ClusterIP Service manifests
  screenshots/
    pods.png
    logs.png
    service-test.png
  README.md
README.md
LICENSE
```

## Deployment configuration

| Service | Port | Image |
|---|---:|---|
| User | 3000 | microservices-task/user-service:1.0 |
| Product | 3001 | microservices-task/product-service:1.0 |
| Order | 3002 | microservices-task/order-service:1.0 |
| Gateway | 3003 | microservices-task/gateway-service:1.0 |

All containers request 100m CPU and 64Mi memory, with limits of 250m CPU and 128Mi memory. HTTP liveness and readiness probes use `/health`. Containers run as UID/GID 1000 with privilege escalation disabled, all Linux capabilities dropped and RuntimeDefault seccomp. Service account token mounting is disabled.

The gateway receives `USER_SERVICE_URL`, `PRODUCT_SERVICE_URL` and `ORDER_SERVICE_URL` through environment variables. All applications accept `PORT` and run with `NODE_ENV=production`. The gateway uses a five-second upstream request timeout and an internal `NO_PROXY` configuration.

## Getting started

### Prerequisites

Install Git, Docker Desktop (Linux containers), kubectl and Minikube. Start Docker Desktop before continuing. The verified environment used Minikube v1.39.0, kubectl v1.36.3 and Kubernetes v1.37.0.

Clone this repository using its GitHub Code menu and open PowerShell in the repository root. If using the submission ZIP, obtain the accompanying GitHub repository as well: the ZIP contains Kubernetes manifests and evidence, while the repository contains the application source and Dockerfiles required to build the images.

### 1. Start Minikube

```powershell
minikube start -p microservices-task --driver=docker --container-runtime=docker --cpus=4 --memory=4096
minikube status -p microservices-task
kubectl --context=microservices-task get nodes
```

### 2. Build and load images

Run from the repository root:

```powershell
$services = @('user-service','product-service','order-service','gateway-service')
foreach ($service in $services) {
    docker build -t "microservices-task/${service}:1.0" "./Microservices/$service"
    if ($LASTEXITCODE -ne 0) { throw "Build failed: $service" }
    minikube -p microservices-task image load "microservices-task/${service}:1.0"
    if ($LASTEXITCODE -ne 0) { throw "Image load failed: $service" }
}
minikube -p microservices-task image ls
```

Images are loaded directly into Minikube; no external image registry is required. The manifests use `imagePullPolicy: Never`. Dependencies are installed with npm install because the upstream project does not supply lockfiles.

### 3. Deploy the application

```powershell
kubectl --context=microservices-task apply -f ./submission/services/
kubectl --context=microservices-task apply -f ./submission/deployments/
kubectl --context=microservices-task wait --for=condition=Available deployment --all --timeout=180s
kubectl --context=microservices-task get deployments,pods,svc
kubectl --context=microservices-task get endpointslices
```

## API testing

Start port forwarding in a dedicated terminal:

```powershell
kubectl --context=microservices-task port-forward svc/gateway-service 3003:3003
```

Keep that terminal running and execute the following in another PowerShell terminal:

```powershell
curl.exe -i http://localhost:3003/health
curl.exe -i http://localhost:3003/api/users
curl.exe -i http://localhost:3003/api/products
curl.exe -i http://localhost:3003/api/orders
$body = @{userId=1; productId=2} | ConvertTo-Json -Compress
Invoke-RestMethod -Uri http://localhost:3003/api/orders -Method Post -ContentType application/json -Body $body
curl.exe -i http://localhost:3003/api/orders
```

| Method | Gateway endpoint | Downstream endpoint |
|---|---|---|
| GET | /health | Gateway health |
| GET | /api/users | user-service:3000/users |
| GET | /api/products | product-service:3001/products |
| GET | /api/orders | order-service:3002/orders |
| POST | /api/orders | order-service:3002/orders |

The Order Service stores orders in memory; data resets when its process restarts. The health probes check local HTTP responsiveness, not downstream dependency health.

### Internal service discovery

```powershell
kubectl --context=microservices-task exec deployment/gateway-service -- node -e "Promise.all(['http://user-service:3000/users','http://product-service:3001/products','http://order-service:3002/orders'].map(async u => {const r = await fetch(u); console.log(u, 'HTTP', r.status); if (!r.ok) throw new Error(u)})).catch(e => {console.error(e); process.exit(1)})"
kubectl --context=microservices-task logs deployment/gateway-service --tail=30
```

## Verification results

All four Deployments reached availability, all four pods were Running and Ready with zero restarts after integration testing, and all four application Services used ClusterIP. Gateway health, user retrieval, product retrieval, order retrieval and order creation returned HTTP 200. Direct requests from the gateway pod to all three backend service DNS names also returned HTTP 200.

### Running deployments and services

![Kubernetes deployments, pods and services](submission/screenshots/pods.png)

### Inter-service communication

![Gateway communication logs](submission/screenshots/logs.png)

### Port-forwarded API testing

![Successful API responses](submission/screenshots/service-test.png)

## Troubleshooting

| Symptom | Checks |
|---|---|
| Cluster unavailable | Run `minikube status -p microservices-task` and check Docker Desktop. |
| ErrImageNeverPull | Verify the exact image tag with `minikube -p microservices-task image ls`; load missing images. |
| Pod not ready or restarting | Run `kubectl --context=microservices-task describe pod <pod-name>` and inspect container logs. |
| Gateway returns HTTP 500 | Inspect gateway logs, upstream URLs, Services and EndpointSlices; run the internal DNS tests above. |
| Port-forward fails | Check gateway readiness and whether local port 3003 is occupied; use `13003:3003` if necessary and adjust test URLs. |

## Attribution

Based on the original [Microservices-Task](https://github.com/mohanDevOps-arch/Microservices-Task) application. This implementation adds Dockerfiles, configurable application ports and gateway URLs, request logging, Kubernetes manifests and deployment verification. The upstream license is retained in the repository.
