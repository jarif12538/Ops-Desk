# Ops Desk

Ops Desk is a role-based operations and team management application. It brings member, department, group, task, and announcement management into one dashboard, with separate experiences for administrators, team leaders, and members.

## Features

- **Role-based dashboards** for administrators, team leaders, and members.
- **Authentication** with signup, signin, JWT-protected API requests, and session heartbeat.
- **Member management** including member details, department filtering, and active status.
- **Department and group management**, including team leader assignment and group rosters.
- **Task delegation and tracking** with role-aware access and task status updates.
- **Announcements** with department-aware visibility and pinned notices.

## Tech stack

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, React Router, Tailwind CSS, Lucide |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| Authentication | JSON Web Tokens (JWT), bcrypt |

## Project layout

```text
Ops-Desk/
├── Backend/     # Express API, MongoDB models, routes, and middleware
├── Frontend/    # React application
└── README.md
```

## Prerequisites

- Node.js and npm
- A MongoDB instance, local or hosted

## Getting started

### 1. Configure the backend

Create `Backend/.env` with your MongoDB connection string and a private JWT secret:

```env
PORT=3000
Mongo_URI=mongodb://127.0.0.1:27017/ops-desk
JWT_SECRET=replace-with-a-long-random-secret
```

Do not commit `.env` or expose your JWT secret. The backend reads `Mongo_URI` (case-sensitive), and defaults to port `3000` when `PORT` is omitted.

Install dependencies and start the API:

```bash
cd Backend
npm install
npm run dev
```

The API will be available at `http://localhost:3000`. Its root health check is `GET /`.

### 2. Configure the frontend

Create `Frontend/.env` and set the API base URL:

```env
VITE_API_URL=http://localhost:3000/api
```

Install dependencies and start the development server:

```bash
cd Frontend
npm install
npm run dev
```

Open the local URL printed by Vite in your terminal. Keep the backend running while using the frontend.

## Deploying the frontend and backend to Vercel

Deploy the backend and frontend as **two separate Vercel projects**. The frontend must call the backend's public Vercel URL; `localhost` only works on your own computer.

### 1. Deploy the backend

1. Import the repository as a Vercel project.
2. Set **Root Directory** to `Backend`.
3. Add these environment variables in **Project Settings → Environment Variables** for Production (and Preview if you use preview deployments):

   | Variable | Value |
   | --- | --- |
   | `Mongo_URI` | Your MongoDB connection string. Configure the database provider to allow connections from Vercel. |
   | `JWT_SECRET` | A long, random, private signing secret. |
   | `FRONTEND_URL` | The deployed frontend origin, e.g. `https://your-frontend.vercel.app` (no trailing slash). Multiple allowed origins can be comma-separated. |

4. Deploy the backend. The backend project includes a Vercel configuration and exports its Express app as a function; Vercel should not need a long-running `npm start` server.
5. Open the backend deployment's root URL, such as `https://your-backend.vercel.app/`. It should return JSON similar to `{"status":"ok","message":"API is running"}`.

### 2. Deploy the frontend

1. Create a second Vercel project from the same repository.
2. Set **Root Directory** to `Frontend`.
3. Add this environment variable for every environment you will deploy:

   | Variable | Value |
   | --- | --- |
   | `VITE_API_URL` | The backend URL with `/api`, e.g. `https://your-backend.vercel.app/api`. |

4. Deploy or redeploy the frontend. Vite embeds `VITE_API_URL` into the frontend at **build time**, so changing it in Vercel requires a new deployment.

The API client also accepts the backend origin without `/api` and appends the prefix automatically. Do not set this variable to `localhost` for a hosted frontend.

### 3. Verify the connection

- Confirm the backend health URL returns JSON before testing the frontend.
- Sign in to the frontend, then open browser developer tools → **Network**. The request should go to `https://your-backend.vercel.app/api/auth/signin` and return JSON.
- If the request goes to the frontend's Vercel domain or returns an HTML page, check `VITE_API_URL` in the **Frontend** project's settings and redeploy it.
- If the browser reports a CORS error, set `FRONTEND_URL` in the **Backend** project to the exact frontend origin (scheme and hostname, without a path). For Vercel preview URLs, add the preview origin to the comma-separated list or configure the appropriate environment-specific value, then redeploy the backend.
- If the backend returns a database error, verify `Mongo_URI`, the MongoDB user's credentials/permissions, and the database provider's network access list. Redeploy after updating backend environment variables.

Use the provided [Backend/.env.example](./Backend/.env.example) and [Frontend/.env.example](./Frontend/.env.example) as local templates. Do not commit real credentials or use example values in production.

## Available commands

### Backend (`Backend/`)

| Command | Description |
| --- | --- |
| `npm run dev` | Start the API with Nodemon |
| `npm start` | Start the API with Nodemon |

### Frontend (`Frontend/`)

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

## How Ops Desk works

Ops Desk is a browser-based frontend connected to a separate REST API. The frontend collects user actions and sends JSON requests to the backend. The backend checks authentication and role permissions, reads or updates MongoDB through Mongoose, and returns JSON for the interface to display.

### Typical organization setup and daily workflow

1. **Start the API and frontend.** Configure MongoDB and the environment variables, then run both applications as described in [Getting started](#getting-started).
2. **Create accounts.** A person can register using their name, username, email, and password. Public signup creates a standard `user` account. Sign in with an email and password to enter the workspace.
3. **Provision the first administrator.** Public signup does not let someone choose an administrator role. An initial admin account must be provisioned by a trusted operator in the database or through a controlled setup process. After that, an administrator can create accounts and set their roles in Member Management.
4. **Create departments.** An administrator creates the organization's departments. Departments help organize members and groups and can be used to target announcements.
5. **Create groups and staff them.** An administrator creates each group under a department, adds existing members, and assigns a team leader. Assigning a leader gives that account the `team_leader` role and links it to the group. A user's group assignment is kept in sync when administrators move members between groups.
6. **Delegate and complete work.** An administrator or team leader creates a task with a title and description, and may set its assignee, group, priority, and due date. Team leaders are intended to delegate to members of their own group. Members see their assigned tasks and update task status as work progresses. Administrators can manage tasks across the workspace.
7. **Share organization updates.** An administrator publishes an announcement for all departments or targets one department. Announcements can be prioritized and pinned; users see global announcements and announcements matching their department.
8. **Monitor activity.** Dashboards summarize role-appropriate tasks, announcements, group membership, and progress. Sign-in, sign-out, and periodic heartbeats update presence information; an account is considered recently online when its activity timestamp is within the last ten minutes.

### What each role can do

| Role | Workspace experience | Main capabilities |
| --- | --- | --- |
| **Administrator (`admin`)** | Admin dashboard | Manage members and roles; manage departments and groups; assign team leaders and group members; create, edit, and delete tasks; publish, pin, and delete announcements; view organization-wide task and member data. |
| **Team leader (`team_leader`)** | Team Leader Hub | View group and team task information, delegate tasks, and update task progress. Task assignment and data access are restricted by backend rules. |
| **Member (`user`)** | Worker Workspace | See their assigned tasks and relevant announcements, and update the status of their own tasks. |

The frontend also has route guards to direct users to their role's dashboard. The backend independently enforces protected endpoints and role checks; frontend navigation is not a substitute for API authorization.

### Screens and navigation

| Route | Screen |
| --- | --- |
| `/signup` | Create an account. |
| `/signin` | Sign in. |
| `/admin` | Admin overview and organization activity. |
| `/admin/members` | Search, filter, create, edit, activate/deactivate, and remove member accounts. |
| `/admin/departments` | Create, edit, and remove departments. |
| `/admin/groups` | Create groups, manage rosters, and assign team leaders. |
| `/admin/tasks` | Review and manage organization tasks. |
| `/admin/announcements` | Publish, pin/unpin, and remove announcements. |
| `/leader` | Team Leader Hub with group overview, progress, members, and task delegation. |
| `/leader/team` | Alias for the Team Leader Hub. |
| `/leader/tasks` | Task management screen. |
| `/leader/announcements` | Announcements screen. |
| `/dashboard` | Member workspace with assigned tasks and announcements. |

The member routes `/dashboard/tasks` and `/dashboard/announcements` also resolve to the member workspace dashboard.

### Application flow in more detail

#### Sign-up, sign-in, and session

- The signup form sends the required name, username, email, and password to `POST /api/auth/signup`. The backend checks required fields and duplicate email/username, stores the password as a bcrypt hash, assigns the default `user` role, and returns a JWT with user details.
- The sign-in form sends email and password to `POST /api/auth/signin`. The backend verifies the account and password, rejects inactive accounts, updates the last-active timestamp, and returns a JWT.
- The frontend stores the JWT and current user in `localStorage`. API calls attach the JWT as a bearer token. A protected frontend route sends signed-out users to `/signin` and redirects signed-in users away from routes for other roles.
- While signed in, the frontend sends a heartbeat every two minutes. Signing out calls the API and clears the browser's stored session.

#### Members, departments, and groups

- Member records include identity and contact information, role, department, position, group, and active/online status. Administrators can search and filter the member list, create or edit accounts, toggle active status, and remove accounts.
- Department records have a name and optional description. Renaming a department updates matching member department values; deleting one clears that department from matching members.
- A group belongs to a department and can have one team leader and a roster of members. Administrators can create/edit groups, add or remove members, and assign a leader. Removing a member clears their group assignment; removing the leader also clears the leader role.
- The backend stores group and user relationships so that the group roster, a member's group, and the leader's group can be used when presenting and authorizing work.

#### Task lifecycle

- Tasks contain a title and description, with optional due date, priority, assignee, and group. New tasks default to `pending` and `medium` priority.
- Administrators can create tasks and manage task fields across the organization. Team leaders can create tasks for their team. Members can view tasks assigned to them and update their own task status.
- Supported priorities are `low`, `medium`, `high`, and `urgent`. Supported statuses are `pending`, `in-progress`/`in_progress`, and `completed`.
- The admin dashboard and team/member views display task lists and status summaries; the team leader dashboard calculates overall completion from completed tasks.

#### Announcement lifecycle

- Administrators create an announcement with a title and message, optionally selecting a priority and target department.
- A missing or `all` target means the announcement is organization-wide. Otherwise, users see it when its target department matches their own.
- Administrators can pin/unpin or delete announcements. Lists sort pinned announcements first, then show newer announcements before older ones.

## API reference

All application endpoints are under `/api`. Protected routes require an `Authorization: Bearer <token>` header. Request and response bodies use JSON unless otherwise stated.

### Authentication — `/api/auth`

| Method and path | Access | Purpose |
| --- | --- | --- |
| `POST /signup` | Public | Register a standard member account and start a session. |
| `POST /signin` | Public | Authenticate with email and password. |
| `POST /signout` | Signed in | Mark the user offline and sign out. |
| `POST /logout` | Signed in | Alias for signout. |
| `POST /heartbeat` | Signed in | Refresh the user's presence and last-active time. |

### Members — `/api/user-management`

All listed endpoints require an administrator token.

| Method and path | Purpose |
| --- | --- |
| `GET /` | List members. Optional query filters: `department`, `role`, `isActive`, and `search`. |
| `GET /departments` | List departments for member-management workflows. |
| `GET /username/:username` | Find a member by username. |
| `GET /:id` | Retrieve one member. |
| `POST /` | Create a member, optionally including role, department, position, phone, and group. |
| `PUT /:id` | Update member details, role, group, active status, or password. |
| `PATCH /:id/toggle-active` | Toggle member active status. |
| `DELETE /:id` | Delete a member. |

### Departments — `/api/departments`

All routes require a signed-in user; create, update, and delete require an administrator.

| Method and path | Purpose |
| --- | --- |
| `GET /` | List departments. |
| `GET /:id` | Retrieve a department. |
| `POST /` | Create a department. |
| `PUT /:id` | Update a department. |
| `DELETE /:id` | Delete a department and clear the department value from matching users. |

### Groups — `/api/groups`

Group reads require an administrator or team leader. Group changes require an administrator.

| Method and path | Purpose |
| --- | --- |
| `GET /` | List groups. Optional query filter: `department`. |
| `GET /:id` | Retrieve group details, leader, and roster. |
| `POST /` | Create a group with a name and department. |
| `PUT /:id` | Update group information or active status. |
| `PATCH /:id/team-leader` | Assign a team leader; send `{ "userId": "..." }`. |
| `POST /:id/members` | Add a member; send `{ "userId": "..." }`. |
| `DELETE /:id/members/:userId` | Remove a member from a group. |
| `DELETE /:id` | Delete a group. |

### Tasks — `/api/tasks`

All routes require a signed-in user. Task creation is for administrators/team leaders; deletion is administrator-only. Reads and updates are filtered/checked by role in the backend.

| Method and path | Purpose |
| --- | --- |
| `GET /` | List tasks visible to the current role. Optional filters: `status` and `priority`. |
| `GET /:id` | Retrieve task details, subject to ownership/role checks. |
| `POST /` | Create a task. Requires a title and description; may include `assignedTo`, `dueDate`, `priority`, and `group`. |
| `PUT /:id` | Update task fields allowed for the current role. |
| `PATCH /:id/status` | Update task status using a JSON `status` field. |
| `DELETE /:id` | Delete a task. |

### Announcements — `/api/announcements`

All routes require a signed-in user. Creating, pinning, and deleting announcements are administrator-only.

| Method and path | Purpose |
| --- | --- |
| `GET /` | List announcements visible to the current user; admins may filter with `department`. |
| `GET /:id` | Retrieve an announcement. |
| `POST /` | Publish an announcement with a title and `message`; optional priority and department targeting. |
| `PATCH /:id/pin` | Toggle whether the announcement is pinned. |
| `DELETE /:id` | Delete an announcement. |

## Project structure

```text
Ops-Desk/
├── Backend/
│   ├── config/          # MongoDB connection
│   ├── controllers/     # Request handling and business rules
│   ├── middleware/      # JWT authentication and role checks
│   ├── modles/          # Mongoose schemas (directory name as in project)
│   ├── routes/          # API endpoint definitions
│   ├── utils/           # Shared backend utilities, including JWT generation
│   └── server.js        # Express entry point and route mounting
├── Frontend/
│   └── src/
│       ├── components/  # Shared route protection and layout
│       ├── context/     # Authentication/session state
│       ├── pages/       # Admin, leader, and member screens
│       ├── services/    # Frontend API service helpers
│       └── Register_page/ # Signup and signin screens
└── README.md
```

## Notes and deployment considerations

- The frontend base URL must include `/api`, for example `http://localhost:3000/api`; service calls append paths such as `/auth/signin`.
- The backend connects to MongoDB using `Mongo_URI` and uses `JWT_SECRET` to sign tokens. Keep both values private.
- Passwords are hashed before being stored. The frontend stores the session token in `localStorage`; consider your deployment's security requirements when choosing a session strategy.
- Configure CORS, environment variables, MongoDB access, and HTTPS appropriately for deployment. Build the frontend with `npm run build` and serve the generated assets using your hosting platform.
- No automatic email invitations or notifications are part of the described flow; accounts and announcements are managed within the application.
