# ServiceBook

A full-stack service booking platform where customers can explore services, book appointments, and manage their bookings. Admins can manage services and handle bookings from a separate dashboard.

The project focuses on practical full-stack development, including authentication, booking workflows, database relationships, API integration, and deployment.

## Live Demo

| Resource          | Link                                                             |
| ----------------- | ---------------------------------------------------------------- |
| Web Application   | [ServiceBook](https://service-booking.sujansijakhow.workers.dev) |
| Backend API       | [FastAPI](https://servicebook-api.onrender.com)                  |
| API Documentation | [Swagger UI](https://servicebook-api.onrender.com/docs)          |

### Demo Accounts

The application has separate customer and admin roles.

| Role     | Email                  | Password             |
| -------- | ---------------------- | -------------------- |
| Admin    | `admin@example.com`    | Available on request |
| Customer | `customer@example.com` | Available on request |

The demo accounts are seeded through environment variables. Contact me if you need the credentials.

> **A note about loading time:** The backend runs on Render's free instance. It may take around a minute to respond to the first request after being inactive. This is expected behaviour on the free tier.

## Features

### Customer

- Register and log in with JWT authentication.
- Browse services with search, category, price, and availability filters.
- Sort and paginate service listings.
- View service details and book a preferred date and time.
- Provide contact details, address, and additional notes.
- View and cancel personal bookings.
- Stay signed in with automatic token refresh.

### Admin

- Dashboard showing booking statistics and pending bookings.
- Add, edit, deactivate, and reactivate services.
- View and filter bookings by status and date.
- Manage the booking lifecycle.
- View complete booking information.
- Confirm or cancel bookings.

### Behind the scenes

- Role-based access control.
- JWT access and refresh tokens with rotation and reuse detection.
- Booking status transitions validated by the backend.
- Redis caching for the public service catalogue.
- Celery task processing for notification handling.
- Database migrations managed with Alembic.

## Tech Stack

| Layer              | Technologies                  |
| ------------------ | ----------------------------- |
| Frontend           | Next.js, React, TypeScript    |
| Styling            | Tailwind CSS                  |
| Data Fetching      | TanStack Query                |
| Forms & Validation | React Hook Form, Zod          |
| Backend            | Python, FastAPI               |
| ORM & Migrations   | SQLAlchemy, Alembic           |
| Database           | PostgreSQL                    |
| Caching            | Redis                         |
| Background Tasks   | Celery                        |
| Backend Testing    | Pytest                        |
| Frontend Testing   | Vitest, React Testing Library |
| Frontend Hosting   | Cloudflare Workers            |
| Backend Hosting    | Render                        |

## Architecture

The application follows a frontend-backend architecture. The frontend communicates with the FastAPI backend through REST APIs, while the backend handles authentication, business logic, and database operations.

```mermaid
flowchart TD
    U["Customer / Admin"]
    F["Next.js Frontend<br/>Cloudflare Workers"]
    API["FastAPI Backend<br/>Render"]
    DB[("PostgreSQL")]
    R["Redis"]
    C["Celery Worker"]
    E["Email / Notification Handling"]

    U --> F
    F -->|"REST API / JSON"| API
    API --> DB
    API --> R
    R --> C
    C --> E
```

A few implementation decisions:

- The frontend and backend are deployed separately, so they can be developed and deployed independently.
- The backend is responsible for validating booking rules and permissions rather than relying on frontend checks.
- Redis is used for caching and as the Celery task broker.
- Background tasks handle notification processing without making the main API request wait for that work.

## Database Design

The database currently uses three main entities: Users, Services, and Bookings.

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : creates
    SERVICES ||--o{ BOOKINGS : receives

    USERS {
        int id PK
        string email UK
        string full_name
        string password_hash
        enum role
        boolean is_active
        datetime created_at
    }

    SERVICES {
        int id PK
        string name
        string description
        string category
        decimal price
        int duration_minutes
        boolean is_available
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    BOOKINGS {
        int id PK
        int user_id FK
        int service_id FK
        datetime scheduled_at
        enum status
        string contact_phone
        string address
        string notes
        decimal total_price
        datetime created_at
        datetime updated_at
    }
```

### How the relationships work

- A user can create multiple bookings.
- A service can be associated with multiple bookings.
- Each booking belongs to one customer and one service.
- User roles distinguish between customers and administrators.
- Services are deactivated instead of permanently deleted, helping preserve booking history.
- Each booking stores its total price so the booking retains the price agreed at the time it was created.

### Booking Lifecycle

Bookings follow a defined set of status transitions.

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> CONFIRMED
    PENDING --> CANCELLED
    CONFIRMED --> IN_PROGRESS
    CONFIRMED --> CANCELLED
    IN_PROGRESS --> COMPLETED
    COMPLETED --> [*]
    CANCELLED --> [*]
```

The backend controls which transitions are allowed. It returns the available transitions with booking information, and the frontend uses that information to display the appropriate actions.

This avoids having two different versions of booking rules in the frontend and backend.

## Deployment Decisions and Trade-offs

I chose Cloudflare Workers for the Next.js frontend and Render for the backend, database, and Redis.

The main reason was to deploy the application using services with free-tier options while keeping the frontend and backend independent.

### Why Cloudflare Workers?

The frontend uses Next.js with OpenNext to run on Cloudflare Workers.

Instead of deploying it as a regular static website, OpenNext builds the application into a Worker-compatible format. This allows the application to use server-side functionality supported by the adapter.

### Why Render?

Render provides a straightforward way to deploy the FastAPI backend and provision PostgreSQL and Redis without managing separate servers.

For a personal project and demo, the free-tier setup was a reasonable starting point. However, it comes with some limitations.

### Trade-offs

| Decision                       | Benefit                                  | Trade-off                                                                              |
| ------------------------------ | ---------------------------------------- | -------------------------------------------------------------------------------------- |
| Render free web service        | No initial hosting cost                  | Service sleeps after inactivity and has cold starts                                    |
| Render free PostgreSQL         | Managed database without server setup    | Free database has a limited lifetime (30 days under the plan used for this deployment) |
| Render free Key Value          | Easy Redis integration                   | Data is in-memory and can be lost on restart                                           |
| Celery worker in API container | Avoids running a separate worker service | Worker availability is tied to the API instance                                        |
| Console email backend          | Works without an external email provider | Emails are logged instead of actually delivered                                        |
| Cloudflare Workers + OpenNext  | Hosts the Next.js application separately | Requires adapter-specific build and runtime configuration                              |

These choices were made to get the application deployed and working without introducing unnecessary hosting costs.

For a production application, I would consider a persistent database plan, a separately managed worker, a proper email provider, and more robust monitoring.

## Getting Started Locally

### Prerequisites

- Node.js 24 or compatible version.
- Python 3.12 or later.
- Docker and Docker Compose.
- Git.

### 1. Clone the repository

```bash
git clone https://github.com/sujansijakhow/service-booking.git
cd service-booking
```

### 2. Start the backend services

Go into the backend directory and configure the environment:

```bash
cd backend
cp .env.example .env
```

Review the environment variables before starting the services.

From the project root, run:

```bash
docker compose up -d --build
```

This starts the backend, PostgreSQL, Redis, Celery worker, and Mailpit.

The backend applies database migrations during startup.

### 3. Seed demo data

From the project root:

```bash
docker compose exec backend python -m scripts.seed
```

This creates the initial admin and customer accounts, along with sample services and bookings.

### 4. Start the frontend

Open another terminal:

```bash
cd frontend
cp .env.example .env.local
npm install
```

Set the API URL in `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

Then start the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

The local seed script uses `admin@example.com` with the default admin password `Admin12345`.

### Useful Local URLs

| Service               | URL                        |
| --------------------- | -------------------------- |
| Frontend              | http://localhost:3000      |
| Backend               | http://localhost:8000      |
| Swagger Documentation | http://localhost:8000/docs |
| Mailpit               | http://localhost:8025      |

## Environment Variables

### Backend

| Variable                 | Purpose                               |
| ------------------------ | ------------------------------------- |
| `DATABASE_URL`           | PostgreSQL connection                 |
| `REDIS_URL`              | Redis connection for caching          |
| `CELERY_BROKER_URL`      | Redis connection for background tasks |
| `JWT_SECRET_KEY`         | JWT signing secret                    |
| `ENVIRONMENT`            | Development or production mode        |
| `CORS_ORIGINS`           | Allowed frontend origins              |
| `FRONTEND_URL`           | Frontend URL used in links            |
| `EMAIL_BACKEND`          | Email backend (`smtp` or `console`)   |
| `RUN_WORKER`             | Whether to start the Celery worker    |
| `SEED_ON_START`          | Whether to seed demo data on startup  |
| `SEED_ADMIN_PASSWORD`    | Seeded admin password                 |
| `SEED_CUSTOMER_PASSWORD` | Seeded customer password              |

### Frontend

| Variable              | Purpose                                   |
| --------------------- | ----------------------------------------- |
| `NEXT_PUBLIC_API_URL` | Backend API base URL, including `/api/v1` |

The frontend API URL is included at build time, so it must be configured before building the production application.

## Testing

### Backend

```bash
cd backend
pytest
```

### Frontend

```bash
cd frontend
npm test
```

The tests cover important application logic such as authentication token refresh, URL-based filters, date and time handling, validation, booking status helpers, and frontend forms and components.

## Project Structure

```text
service-booking/
│
├── backend/
│   ├── app/
│   ├── alembic/
│   ├── scripts/
│   └── tests/
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── .github/
│   └── workflows/
│
├── docker-compose.yml
├── render.yaml
└── README.md
```

## Future Improvements

Some areas I would like to improve as the project grows:

- Integrate a proper email service for real notification delivery.
- Move background workers into a separate service.
- Add browser-level end-to-end testing.
- Improve monitoring and error tracking.
- Move to persistent production infrastructure.
- Add more advanced booking availability and scheduling options.
