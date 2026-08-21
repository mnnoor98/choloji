# চল যাই

GPS-based vehicle and verified-driver contact directory for Bangladesh. The application does not book rides, calculate fares, or process passenger trip payments.

## Repository layout

```text
apps/admin-web       Angular admin portal
apps/mobile          Ionic Angular/Capacitor consumer app
apps/gps-simulator   Vendor-neutral GPS simulator
src/CholoJai.Api     ASP.NET Core REST/SignalR host
src/CholoJai.Worker  Background worker host
src/CholoJai.Domain  Initial domain model
docs                 Approved requirements and design decisions
tests                Unit and architecture test projects
```

## Prerequisites

- .NET SDK 10.0.400 (pinned in `global.json`)
- Node.js 24.15 or newer within Angular 22's supported Node 24 range
- npm 11
- Docker Desktop or another Docker Compose implementation

Docker is not currently installed on the original development machine; install it before running local infrastructure.

## Local setup

1. Copy `.env.example` to `.env` and replace every placeholder secret.
2. Start infrastructure with `docker compose up -d`.
3. Restore/build backend with `dotnet restore` and `dotnet build --no-restore`.
4. In each app directory, run `npm ci` and then `npm run build` or `npm start`.
5. Run backend tests with `dotnet test --no-build`.

On Windows, `run-choloji.bat` performs the checks, starts Docker infrastructure,
and opens the API, mobile app, and admin portal in separate terminal windows.
Run `run-choloji.bat stop` to stop Docker services without deleting database data.

Never commit `.env`, credentials, real identity documents, production GPS payloads, or personal data.

## Documentation

Start with `docs/MVP_SCOPE.md`, `docs/ARCHITECTURE_SPECIFICATION.md`, `docs/DATABASE_ERD_AND_DATA_MODEL.md`, and `docs/API_AND_GPS_CONTRACT.md`.
