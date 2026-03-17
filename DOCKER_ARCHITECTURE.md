# Docker Architecture & Deployment Documentation

This document describes how the Cookie Clicker ecosystem is structured in Docker and how to manage the individual components.

## 🏗 Container Architecture

The system is split into two independent projects to allow for isolated updates and better resource management.

### 1. Cookie Clicker App (`CookieApp`)
- **NAS Directory**: `/volume1/docker/CookieApp`
- **Container Name**: `CookieApp`
- **Docker Compose Project**: `cookie-app`
- **Description**: The main Next.js application.
- **Port mapping**: `9010 -> 9002`

### 2. Notification Bot (`CookieNotification`)
- **NAS Directory**: `/volume1/docker/Notification`
- **Container Name**: `CookieNotification`
- **Docker Compose Project**: `cookie-bot`
- **Description**: The Python-based Telegram notification and broadcast system.
- **Port mapping**: `9011 -> 9011`

## 🚀 Deployment & Updates

The deployment is automated via `scripts/upload.ps1`. The script supports targeted updates.

### Commands

| Use Case | Command |
| :--- | :--- |
| **All Services** | `.\scripts\upload.ps1` |
| **Only App** | `.\scripts\upload.ps1 -Service App` |
| **Only Bot** | `.\scripts\upload.ps1 -Service Bot` |

## 🛠 Manual Management on NAS

If you need to SSH into the NAS and manage containers manually:

**Switch to a project directory:**
```bash
cd /volume1/docker/CookieApp
# OR
cd /volume1/docker/Notification
```

**Common Docker Compose commands:**
```bash
sudo docker-compose logs -f      # View logs
sudo docker-compose restart      # Restart service
sudo docker-compose stop/start   # Stop or start service
```

---
*Created on 2026-03-13.*
