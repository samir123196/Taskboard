# TaskBoard — Microservices on Kubernetes (Beginner Friendly)

This repo contains a tiny microservice app with two APIs and a PostgreSQL database, deployable on Kubernetes with Ingress, HPAs, and persistent storage.

## Services

- `tasks-api` (Node/Express + PostgreSQL): CRUD for tasks, REST at `/api/tasks`
- `stats-api` (FastAPI): calls `tasks-api` and returns aggregate stats at `/api/stats`
- `ui` (Nginx static): minimal web UI that calls both APIs
- `postgres` (Deployment + PVC): persistent PostgreSQL database

## Quickstart

### 1) Prereqs
- Docker Desktop (enable Kubernetes) **or** Minikube
- Git, Node.js 20+, Python 3.11+, Docker Hub account

### 2) Build & Push Images
Replace `DOCKERHUB_USERNAME` then run:
```bash
docker login

cd tasks-api
docker build -t DOCKERHUB_USERNAME/tasks-api:v1 .
docker push DOCKERHUB_USERNAME/tasks-api:v1
cd ..

cd stats-api
docker build -t DOCKERHUB_USERNAME/stats-api:v1 .
docker push DOCKERHUB_USERNAME/stats-api:v1
cd ..

cd ui
docker build -t DOCKERHUB_USERNAME/taskboard-ui:v1 .
docker push DOCKERHUB_USERNAME/taskboard-ui:v1
cd ..
```

### 3) Deploy to Kubernetes
```bash
kubectl apply -f k8s/00-namespace.yaml
kubectl apply -f k8s/01-secret-postgres.yaml -f k8s/02-configmap-postgres.yaml -f k8s/03-pvc-postgres.yaml -f k8s/04-deploy-postgres.yaml
kubectl apply -f k8s/10-deploy-tasks.yaml -f k8s/20-deploy-stats.yaml -f k8s/30-deploy-ui.yaml -f k8s/12-hpa-tasks.yaml -f k8s/22-hpa-stats.yaml
kubectl apply -f k8s/40-ingress.yaml
kubectl get all -n taskboard
```

### 4) Hosts mapping
- Docker Desktop: add `127.0.0.1 taskboard.local` to Windows hosts file:  
  `C:\Windows\System32\drivers\etc\hosts`
- Minikube: `minikube ip` (e.g., `192.168.49.2`) then add `192.168.49.2 taskboard.local`

### 5) Open
Visit: **http://taskboard.local**

### 6) Test
```bash
curl http://taskboard.local/api/tasks
curl -X POST http://taskboard.local/api/tasks -H "Content-Type: application/json" -d '{"title":"First task"}'
curl http://taskboard.local/api/stats
```

### Troubleshooting
- `error: no objects passed to apply` → wrong file path
- Ingress 404 → ensure Nginx ingress controller is running; hosts mapping is correct
- Images won't pull → repos must be public and names must match YAML

### Cleanup
```bash
kubectl delete namespace taskboard
```

## Security Notes
- DB password in Kubernetes Secret, ConfigMap for non-secrets
- Only Ingress exposes traffic; services are ClusterIP
- Health probes, resource requests/limits, HPAs enabled
