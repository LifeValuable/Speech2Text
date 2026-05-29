# Настройка CI/CD (GitHub Actions → VPS)

Деплой работает так: `git push` → тесты → SSH на VPS → `docker compose up --build`.

---

## 1. Подготовка VPS

### Установить Docker и Git

```bash
sudo apt update && sudo apt install -y git curl
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
# Перелогиниться, чтобы группа применилась
```

### Создать SSH-ключ для деплоя

На VPS создаём отдельную пару ключей (не использовать личный ключ):

```bash
ssh-keygen -t ed25519 -f ~/.ssh/deploy_key -N ""
cat ~/.ssh/deploy_key.pub >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
```

Приватный ключ (`~/.ssh/deploy_key`) нужно скопировать — он пойдёт в GitHub Secrets.

```bash
cat ~/.ssh/deploy_key
```

### Склонировать репозиторий

```bash
git clone https://github.com/ВАШ_ЛОГИН/ВАШ_РЕПО.git /opt/transcriber
cd /opt/transcriber
```

### Создать .env на сервере

```bash
cp .env.example .env
nano .env   # Заполнить реальными значениями
```

Заполнить обязательные поля: `DB_PASSWORD`, `APP_JWT_SECRET`, `APP_FRONTEND_URL`, `APP_BASE_URL`, `FRONTEND_PORT`.

---

## 2. Настройка GitHub

### Создать репозиторий и запушить код

Если репо ещё нет — создать на https://github.com/new (можно приватное).

```bash
git remote add origin https://github.com/ВАШ_ЛОГИН/ВАШ_РЕПО.git
git push -u origin master
```

### Добавить Secrets

Открыть: **GitHub репо → Settings → Secrets and variables → Actions → New repository secret**

| Имя секрета   | Значение                                          |
|---------------|---------------------------------------------------|
| `VPS_HOST`    | IP-адрес или домен VPS (например `95.163.12.34`)  |
| `VPS_USER`    | Имя пользователя SSH (например `ubuntu` или `root`) |
| `VPS_SSH_KEY` | Приватный ключ целиком (содержимое `~/.ssh/deploy_key`) |
| `VPS_PORT`    | SSH-порт, если не 22 (можно не добавлять)         |
| `VPS_APP_DIR` | Путь к репозиторию на VPS (например `/opt/transcriber`) |

Пример содержимого `VPS_SSH_KEY` (вставлять полностью, включая заголовки):
```
-----BEGIN OPENSSH PRIVATE KEY-----
b3BlbnNzaC1rZXktdjEAAAAA...
-----END OPENSSH PRIVATE KEY-----
```

---

## 3. Как работает пайплайн

```
git push origin main
       │
       ▼
  GitHub Actions
  ┌─────────────────────────────────────────────┐
  │  test-backend  │  test-frontend              │
  │  mvn test      │  npm run test               │
  │  (+ postgres   │                             │
  │   сервис)      │                             │
  └───────┬────────┴──────────────┬──────────────┘
          │   оба теста прошли    │
          └───────────┬───────────┘
                      ▼
                   deploy
             SSH → git pull
             docker compose up -d --build
             docker image prune -f
```

- На **PR** — только тесты, деплоя нет
- На **push в main/master** — тесты + деплой

---

## 4. Мониторинг деплоя

Статус последнего деплоя: **GitHub репо → Actions**

Логи контейнеров на сервере:
```bash
docker compose logs -f --tail=100
docker compose ps
```

Откатиться на предыдущую версию:
```bash
cd /opt/transcriber
git log --oneline -10        # Найти нужный коммит
git checkout <commit-hash>
DOCKER_BUILDKIT=1 docker compose up -d --build
```

---

## 5. Обновление .env на сервере

Файл `.env` не хранится в git (он в `.gitignore`). При изменении переменных нужно вручную отредактировать его на VPS:

```bash
nano /opt/transcriber/.env
docker compose up -d   # Перезапустить без пересборки
```
