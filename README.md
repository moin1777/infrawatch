# InfraWatch

InfraWatch is a production-like SRE/DevOps demonstration project. It brings together a Node.js Express application, complete containerization using Docker, orchestration via Docker Compose, automated provisioning with Ansible, CI/CD with GitHub Actions, and an extensive monitoring and observability stack (Prometheus, Grafana, Node Exporter, and Alertmanager).

## Architecture

*   **Node.js App**: A basic Express server mimicking a production service. Exposes metrics at `/metrics`.
*   **Nginx**: Reverse proxy to the app. 
*   **Prometheus**: Time-series database gathering metrics from the Node app and Node Exporter.
*   **Grafana**: Analytics and monitoring platform. Preconfigured to use Prometheus.
*   **Node Exporter**: Exposes machine-level metrics (CPU, disk, memory).
*   **Alertmanager**: Routes alerts to a Discord webhook based on Prometheus alert rules.

## Setup Instructions

1.  Clone this repository.
2.  (Optional) Setup your Discord Webhook in `alertmanager/alertmanager.yml`.
3.  Deploy locally via Docker Compose:
    ```bash
    docker-compose up --build -d
    ```
4.  Access the services:
    *   **App**: `http://localhost:3000` (Direct) or `http://localhost:80` (through Nginx)
    *   **Prometheus**: `http://localhost:9090`
    *   **Alertmanager**: `http://localhost:9093`
    *   **Grafana**: `http://localhost:3001` (Default login: `admin` / `admin`, skip if anonymous auth is configured)

## Endpoints for Testing Scenarios

*   `GET /health`: Routine healthcheck confirming app is up.
*   `GET /metrics`: Scraped by Prometheus.
*   `GET /users`: Sample data payload.
*   `GET /slow`: Latency simulation (delays 10 seconds).
*   `GET /crash`: Forces a `process.exit(1)`.

## Failure Simulation & Incident Response

### High Latency Scenario
Trigger high latency by hitting `http://localhost/slow` in succession.
*   **Detection**: Prometheus detects average latency > 2s via `rate(http_request_duration_seconds_sum[1m]) / rate(http_request_duration_seconds_count[1m]) > 2`.
*   **Alert**: The `HighLatency` alert switches from `PENDING` to `FIRING`.
*   **Notification**: AlertManager triggers the Discord webhook.

### Application Crash Scenario
Trigger a crash by fetching `http://localhost/crash`.
*   **Detection**: Docker Compose immediately tries to restart it due to `restart: always`. If it loops, Prometheus detects `up == 0`.
*   **Alert**: `InstanceDown` alert triggers after 1 minute of downtime.
*   **Resolution**: SRE investigates logs (`docker-compose logs app`), checks metrics, and identifies the crash endpoint was invoked. To fully restore, wait for Docker to respawn a healthy container.

## Ansible Deployment

To deploy to remote environment:
1. Populate `ansible/inventory` with target server IP.
2. Ensure you have SSH access.
3. Run the playbooks:
```bash
ansible-playbook -i ansible/inventory ansible/setup-system.yml -u root
ansible-playbook -i ansible/inventory ansible/install-docker.yml -u deploy
ansible-playbook -i ansible/inventory ansible/deploy.yml -u deploy
```

## GitHub Actions CI/CD
On every push to `main`:
1.  Tests are validated (`npm test`).
2.  Docker Compose configuration is sanity-checked.
3.  Ansible files are linted.
4.  Docker images are built.
5.  (Mocked) deployment runs the Ansible playbook over SSH to the target env.