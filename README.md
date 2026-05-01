# Blogify Assignment

Scalable REST API with JWT authentication, role-based access, MongoDB persistence, Redis caching, and a Vite React UI for testing the APIs.

## Features

- User registration and login with bcrypt password hashing
- JWT Bearer authentication
- Role-based access with `USER` and `ADMIN`
- Versioned REST APIs under `/api/v1`
- Blog CRUD with author/admin update and delete permissions
- Express validation, input sanitization, centralized error handling, rate limiting, and Helmet security headers
- MongoDB with Mongoose models
- Redis cache for public blog listing
- Swagger docs at `/api-docs`
- Dockerfile and Docker Compose setup for app, MongoDB, and Redis
- Vite React frontend in `client/`

## Tech Stack

Backend: Node.js, Express, MongoDB, Mongoose, Redis, JWT, bcrypt in `server/`  
Frontend: React, Vite, lucide-react  
Docs: Swagger UI 
Deployment: Docker and Docker Compose

## Local Setup

1. Install backend dependencies:

```bash
npm install --prefix server
```

2. Install frontend dependencies:

```bash
npm install --prefix client
```

3. Create `server/.env` from `server/.env.example` and update values if needed. This repo already includes a local development `server/.env`:

```bash
cp server/.env.example server/.env
```

4. Start MongoDB and Redis with Docker Desktop:

```bash
npm run infra:up
```

This starts:

- MongoDB on `mongodb://127.0.0.1:27017/blogify_assignment`
- Redis on `redis://127.0.0.1:6379`

If this command fails, open Docker Desktop first and wait until it says Docker is running, then run the command again.

5. Run the API:

```bash
npm run dev --prefix server
```

6. In another terminal, run the Vite frontend:

```bash
npm run dev --prefix client
```

API: `http://localhost:5000/api/v1`  
Frontend: `http://localhost:5173`  
Swagger: `http://localhost:5000/api-docs`

To stop MongoDB and Redis:

```bash
npm run infra:down
```

## Docker Setup

Run the full stack with MongoDB and Redis:

```bash
docker compose up --build
```

Open `http://localhost:5000` for the built React app and `http://localhost:5000/api-docs` for API documentation.

## API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/v1/health` | No | Health check |
| POST | `/api/v1/auth/register` | No | Register user |
| POST | `/api/v1/auth/login` | No | Login and receive JWT |
| GET | `/api/v1/auth/me` | Yes | Current user |
| GET | `/api/v1/auth/admin/users` | ADMIN | List users |
| GET | `/api/v1/blogs` | No | List blogs |
| POST | `/api/v1/blogs` | Yes | Create blog |
| GET | `/api/v1/blogs/:id` | No | Get blog |
| PUT | `/api/v1/blogs/:id` | Author/Admin | Update blog |
| DELETE | `/api/v1/blogs/:id` | Author/Admin | Delete blog |

Use this header for protected routes:

```text
Authorization: Bearer <token>
```

## Scalability Note

The project uses modular routing, versioned APIs, centralized middleware, and separate config files so new modules can be added without changing the app bootstrap. Redis is used for read-heavy blog listing cache and can be extended for sessions, rate-limit storage, or expensive query caching. For production scale, the API can run behind a load balancer with multiple stateless Node.js containers, MongoDB Atlas or a replica set, Redis as a shared cache, and logs/metrics shipped to an observability stack.
