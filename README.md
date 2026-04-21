# Flood Assessment

A simple flood damage assessment app for recording farm assessments offline in the browser and syncing them to an ASP.NET Core backend when the API is available.

## Setup Instructions

### Prerequisites

- .NET 8 SDK
- Visual Studio Code or another editor
- Chrome, if using the included VS Code frontend launch configuration
- Internet access for the first `dotnet restore` so NuGet packages can be downloaded

### Run the Backend

From the repository root:

```bash
cd FloodAssessment
dotnet restore
dotnet run
```

The API runs at:

```text
http://localhost:5200
```

Swagger is available in development at:

```text
http://localhost:5200/swagger
```

### Run the Frontend

Option 1: VS Code

1. Open the repository in VS Code.
2. Go to Run and Debug.
3. Select `Launch Frontend`.
4. Start the debugger.

Option 2: Browser

Open this file directly in Chrome:

```text
FloodAssessment/UI/index.html
```

### Database

The backend uses SQLite. The database file is created automatically when the API starts:

```text
FloodAssessment/FloodAssessment.db
```

The connection string is configured in:

```text
FloodAssessment/appsettings.json
```

## Project Structure

```text
FloodAssessment/
├── .vscode/
│   └── launch.json
├── FloodAssessment/
│   ├── Controllers/
│   │   └── FarmController.cs
│   ├── Data/
│   │   └── AppDbContext.cs
│   ├── Models/
│   │   └── Farm.cs
│   ├── Properties/
│   │   └── launchSettings.json
│   ├── UI/
│   │   ├── add-farm.html
│   │   ├── api.js
│   │   ├── app.js
│   │   ├── index.html
│   │   ├── storage.js
│   │   └── sync.html
│   ├── FloodAssessment.csproj
│   ├── FloodAssessment.http
│   ├── Program.cs
│   ├── appsettings.Development.json
│   └── appsettings.json
├── FloodAssessment.sln
└── README.md
```

Generated files such as `bin/`, `obj/`, `.vscode/chrome-debug-profile/`, and `FloodAssessment/FloodAssessment.db` are created locally while building, debugging, or running the app.

## How The App Works

- New assessments are saved to browser `localStorage` first so the app can work offline.
- Pending browser assessments can be synced from `sync.html`.
- Successfully synced assessments are posted to the backend and then removed from browser storage.
- The dashboard shows database assessments when the backend is online.
- If the backend is offline, the dashboard shows only pending browser assessments.

## Assumptions Made

- The backend API runs locally on `http://localhost:5200`.
- The frontend is a static HTML/CSS/JavaScript app, not a bundled SPA framework.
- Browser storage is treated as an offline outbox, not permanent storage for synced records.
- SQLite is sufficient for local persistence and simple deployment.
- `EnsureCreated()` is acceptable for this project stage instead of EF Core migrations.
- CORS is open for local development so the static frontend can call the API.

## Architecture And Design Decisions

- ASP.NET Core Web API handles persistence and exposes farm assessment endpoints.
- Entity Framework Core is used as the data access layer.
- SQLite replaced the in-memory database so synced data survives backend restarts.
- The frontend keeps pending assessments in `localStorage` to support offline entry.
- The sync flow uses `POST /api/farm` to move pending local records into the database.
- The dashboard loads pending local records immediately, then refreshes from the backend when available to keep the UI responsive.
- Backend availability is checked with a real API request instead of relying only on `navigator.onLine`.
