# Surveyor

A professional web application for surveyors to perform and manage levelling and traverse calculations. Supports both Height of Collimation and Rise & Fall methods, with traverse adjustment using Compass (Bowditch) and Transit rules.

## Architecture

```
┌─────────────┐
│   React     │
│  Frontend   │
│ (Vite + TW) │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Node.js   │
│   :3000     │
│ (REST + WS) │
└──────┬──────┘
       │
       ▼
   ┌─────────┐
   │ MongoDB │
   └─────────┘
```

A single Node.js backend serves the REST API and a WebSocket endpoint for real-time project updates on the same port.

## Features

### Levelling Surveys

- **Height of Collimation** — automatic HoC and reduced level calculation
- **Rise & Fall** — step-by-step height difference computation
- Cross-section support (left/center/right points)
- Arithmetic checks and closing error computation
- Draft and completed survey states

### Traverse Surveys

- Open, closed, and loop traverse support
- Compass (Bowditch) and Transit rule adjustments
- Angular closure computation
- Coordinate calculation with known-point snapping

### Project Management

- Create and manage survey projects
- Associate instruments with surveys
- Track project status, dates, and locations
- Add/remove/update project members with role-based permissions (owner/editor/viewer)
- Email invites for teammates who don't have an account yet

### Instruments

- Register and manage survey instruments
- Calibration tracking with upcoming/overdue alerts
- Company-based access control

### Real-Time Collaboration

- WebSocket-based live updates (survey created/updated/deleted, member joined) scoped to each project

### Authentication

- JWT-based authentication with access + refresh tokens
- Refresh token rotation with HTTP-only cookies
- Password reset via email
- Rate limiting on auth endpoints

## Tech Stack

### Backend

| Layer      | Technology              |
| ---------- | ----------------------- |
| Runtime    | Node.js                 |
| Framework  | Express.js               |
| Database   | MongoDB (Mongoose ODM)  |
| Auth       | JWT (access + refresh)  |
| Real-time  | WebSocket (`ws`)        |
| Email      | Brevo HTTP API          |
| Validation | express-validator       |
| Security   | helmet, cors, bcrypt    |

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
├── Backend/
│   ├── app.js                  # Express app setup (middleware, cors, routes)
│   ├── server.js               # Server entry point (DB connect, HTTP + WS listen)
│   └── src/
│       ├── config/             # MongoDB connection
│       ├── controllers/        # Route handlers
│       │   ├── levelingSurveyController.js
│       │   ├── traverseController.js
│       │   ├── userController.js
│       │   ├── instrumentsController.js
│       │   ├── apiKeyController.js
│       │   ├── projectController.js
│       │   ├── memberController.js
│       │   └── tokensController.js
│       ├── middleware/         # Auth, project-role checks, validation, rate limiting
│       ├── models/            # Mongoose schemas
│       ├── routes/            # Express route definitions
│       ├── services/          # Email service, member/invite service
│       ├── websocket/         # Real-time collaboration hub + server
│       └── utils/             # Calculation engines
│           ├── heightOfCollimation.js
│           ├── riseAndFall.js
│           ├── traverseCalculations.js
│           ├── calculations.js   # COGO helpers
│           ├── accessControl.js
│           └── apiKeyUtils.js
│
├── Frontend/                   # React + Vite + TailwindCSS
│
└── README.md
```

## Getting Started

### Prerequisites

- Node.js (v18+)
- MongoDB
- npm

### Installation

```bash
# Clone
git clone <repo-url>
cd survey-leveling-app

# Backend
cd Backend
cp .env.example .env        # Configure MongoDB URI, JWT secrets, etc.
npm install
npm run dev                  # Runs on :3000 (REST + WebSocket)

# Frontend
cd ../Frontend
npm install
npm run dev                  # Runs on :5173
```

### Environment Variables

| Variable             | Description                      |
| --------------------- | --------------------------------- |
| `MONGODB_URI`         | MongoDB connection string         |
| `JWT_ACCESS_SECRET`   | JWT signing secret                |
| `JWT_REFRESH_SECRET`  | Refresh token secret              |
| `PORT`                | Server port                       |
| `CLIENT_URL`          | Frontend URL for CORS             |
| `FRONTEND_URL`        | Frontend URL used in invite/reset email links |
| `API_KEY_SECRET`      | AES encryption key for API keys   |
| `BREVO_API_KEY`       | Brevo API key for transactional email |
| `EMAIL_FROM`          | From address for outgoing email   |

## API Endpoints

### REST (`:3000`)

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
| GET    | `/api/projects/:projectId/members`| List project members           |
| POST   | `/api/projects/:projectId/members`| Add a member (owner only)      |
| PUT    | `/api/projects/:projectId/members/:userId` | Update a member's role (owner only) |
| DELETE | `/api/projects/:projectId/members/:userId` | Remove a member (owner only) |
| GET    | `/api/projects/:projectId/members/search` | Search users to invite   |
| POST   | `/api/projects/:projectId/members/invite` | Invite by email (owner only) |
| GET    | `/api/projects/:projectId/members/invites` | List pending invites (owner only) |
| DELETE | `/api/projects/:projectId/members/invites/:inviteId` | Revoke an invite (owner only) |
| POST   | `/api/projects/:projectId/members/invites/:inviteId/resend` | Resend an invite (owner only) |
| POST   | `/api/members/accept-invite`      | Accept an invite after registering |

### WebSocket (`:3000`)

| Path                       | Description                                         |
| --------------------------- | ---------------------------------------------------- |
| `GET /ws?projectId=<id>`    | Subscribe to real-time updates for a project. Auth via the `accessToken` cookie; the connecting user must be the project owner or a member. |

## Security

- JWT-based auth with token rotation
- Passwords hashed with bcrypt
- API keys encrypted with AES-256-GCM
- HTTP-only cookies for refresh tokens
- Helmet security headers
- CORS origin whitelisting
- Rate limiting on login/logout endpoints
- Input validation with express-validator
- WebSocket connections authenticated and scoped to a caller's actual project membership

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## License

This project is licensed under the MIT License.
