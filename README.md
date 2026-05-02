# Surveyor

A professional web application for surveyors to perform and manage levelling and traverse calculations. Supports both Height of Collimation and Rise & Fall methods, with traverse adjustment using Compass (Bowditch) and Transit rules.

## Architecture

Surveyor uses a **dual-backend architecture** (strangler fig pattern):

- **Node.js backend** — handles all existing features: authentication, surveys, instruments, API keys
- **Go backend** — handles new features: member management, real-time collaboration, activity logging
- Both backends share the **same MongoDB database** and the **same JWT secret** for authentication
- The frontend talks to both backends on different ports

```
┌─────────────┐
│   React     │
│  Frontend   │
│ (Vite + TW) │
└──────┬──────┘
       │
  ┌────┴────┐
  │         │
  ▼         ▼
┌──────┐  ┌──────┐
│Node.js│  │  Go  │
│:3000  │  │:8080 │
└──┬───┘  └──┬───┘
   │         │
   └────┬────┘
        ▼
   ┌─────────┐
   │ MongoDB │
   └─────────┘
```

## Features

### Levelling Surveys (Node.js)

- **Height of Collimation** — automatic HoC and reduced level calculation
- **Rise & Fall** — step-by-step height difference computation
- Cross-section support (left/center/right points)
- Arithmetic checks and closing error computation
- Draft and completed survey states

### Traverse Surveys (Node.js)

- Open, closed, and loop traverse support
- Compass (Bowditch) and Transit rule adjustments
- Angular closure computation
- Coordinate calculation with known-point snapping

### Project Management (Node.js)

- Create and manage survey projects
- Associate instruments with surveys
- Track project status, dates, and locations

### Instruments (Node.js)

- Register and manage survey instruments
- Calibration tracking with upcoming/overdue alerts
- Company-based access control

### Member Management (Go)

- Add/remove/update project members
- Role-based permissions per project

### Real-Time Collaboration (Go — in progress)

- WebSocket-based live updates
- Activity logging for audit trails

### Authentication (Shared)

- JWT-based authentication with access + refresh tokens
- Refresh token rotation with HTTP-only cookies
- Password reset via email
- Rate limiting on auth endpoints

## Tech Stack

### Node.js Backend

| Layer      | Technology              |
| ---------- | ----------------------- |
| Runtime    | Node.js                 |
| Framework  | Express.js              |
| Database   | MongoDB (Mongoose ODM)  |
| Auth       | JWT (access + refresh)  |
| Email      | Nodemailer (Gmail/Ethereal) |
| Validation | express-validator       |
| Security   | helmet, cors, bcrypt    |

### Go Backend

| Layer      | Technology              |
| ---------- | ----------------------- |
| Runtime    | Go                      |
| Framework  | Gin                     |
| Database   | MongoDB (mongo-driver)  |
| Auth       | JWT validation (shared secret) |
| WebSocket  | Gorilla WebSocket       |

### Frontend

| Layer      | Technology              |
| ---------- | ----------------------- |
| Framework  | React                   |
| Build      | Vite                    |
| Styling    | TailwindCSS             |
| Data       | React Query             |

## Project Structure

```
survey-leveling-app/
├── Backend/                    # Node.js backend
│   ├── app.js                  # Express app setup (middleware, cors, routes)
│   ├── server.js               # Server entry point (DB connect, listen)
│   └── src/
│       ├── config/             # MongoDB connection
│       ├── controllers/        # Route handlers
│       │   ├── levelingSurveyController.js
│       │   ├── traverseController.js
│       │   ├── userController.js
│       │   ├── instrumentsController.js
│       │   ├── apiKeyController.js
│       │   ├── projectController.js
│       │   └── tokensController.js
│       ├── middleware/         # Auth, validation, rate limiting, error handling
│       ├── models/            # Mongoose schemas
│       ├── routes/            # Express route definitions
│       ├── services/          # Email service
│       └── utils/             # Calculation engines
│           ├── heightOfCollimation.js
│           ├── riseAndFall.js
│           ├── traverseCalculations.js
│           ├── calculations.js   # COGO helpers
│           ├── accessControl.js
│           └── apiKeyUtils.js
│
├── GoBackend/                  # Go backend (new features)
│   ├── main.go                 # Entry point (Gin router)
│   ├── config/                 # MongoDB connection
│   ├── controllers/            # Member management handlers
│   ├── middlewares/            # JWT auth middleware
│   ├── models/                # Member, activity log models
│   ├── routes/                # Gin route registration
│   ├── services/              # Business logic
│   ├── utils/                 # JWT utilities
│   └── websocket/             # Real-time collaboration (in progress)
│
├── Frontend/                   # React + Vite + TailwindCSS
│
└── README.md
```

## Getting Started

### Prerequisites

- Node.js (v14+)
- Go (v1.21+)
- MongoDB
- npm

### Installation

```bash
# Clone
git clone <repo-url>
cd survey-leveling-app

# Node.js backend
cd Backend
cp .env.example .env        # Configure MongoDB URI, JWT secrets, etc.
npm install
npm run dev                  # Runs on :3000

# Go backend
cd ../GoBackend
cp .env.example .env        # Same MongoDB URI, same JWT secret
go mod download
go run main.go               # Runs on :8080 (or configured PORT)

# Frontend
cd ../Frontend
npm install
npm run dev                  # Runs on :5173
```

### Environment Variables

Both backends need these shared values:

| Variable            | Description                    |
| ------------------- | ------------------------------ |
| `MONGODB_URI`       | MongoDB connection string      |
| `JWT_ACCESS_SECRET` | JWT signing secret (must match)|
| `PORT`              | Server port                    |

Node.js backend also needs:

| Variable            | Description                    |
| ------------------- | ------------------------------ |
| `JWT_REFRESH_SECRET`| Refresh token secret           |
| `CLIENT_URL`        | Frontend URL for CORS          |
| `EMAIL_USER`        | Gmail address (production)     |
| `EMAIL_PASSWORD`    | Gmail app password             |
| `API_KEY_SECRET`    | AES encryption key for API keys|

## API Endpoints

### Node.js Backend (`:3000`)

| Method | Endpoint                          | Description                    |
| ------ | --------------------------------- | ------------------------------ |
| POST   | `/api/users/register`             | Register new user              |
| POST   | `/api/users/login`                | Login                          |
| POST   | `/api/users/refresh-token`        | Refresh access token           |
| POST   | `/api/users/logout`               | Logout current session         |
| GET    | `/api/level/list`                 | List levelling surveys         |
| GET    | `/api/level/:id`                  | Get survey with calculations   |
| POST   | `/api/level`                      | Create levelling survey        |
| PUT    | `/api/level/:id`                  | Update levelling survey        |
| DELETE | `/api/level/:id`                  | Delete levelling survey        |
| GET    | `/api/traverse`                   | List traverse surveys          |
| POST   | `/api/traverse`                   | Create traverse survey         |
| PUT    | `/api/traverse/:id`               | Update traverse survey         |
| POST   | `/api/traverse/calculate`         | Calculate without saving       |
| GET    | `/api/instruments`                | List instruments               |
| POST   | `/api/instruments`                | Create instrument              |
| GET    | `/api/projects`                   | List projects                  |
| POST   | `/api/projects`                   | Create project                 |

### Go Backend (`:8080`)

| Method | Endpoint                          | Description                    |
| ------ | --------------------------------- | ------------------------------ |
| POST   | `/api/members`                    | Add member to project          |
| GET    | `/api/members/:projectId`         | List project members           |
| PUT    | `/api/members/:id`                | Update member role              |
| DELETE | `/api/members/:id`                | Remove member                  |
| WS     | `/ws`                             | Real-time collaboration        |

## Security

- JWT-based auth with token rotation
- Passwords hashed with bcrypt (10 rounds)
- API keys encrypted with AES-256-GCM
- HTTP-only cookies for refresh tokens
- Helmet security headers
- CORS origin whitelisting
- Rate limiting on login/logout endpoints
- Input validation with express-validator

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## License

This project is licensed under the MIT License.
