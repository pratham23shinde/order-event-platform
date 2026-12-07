# Order Event Platform

An event-driven order system. An order placed in the Angular UI is saved, published to **Kafka**,
checked and reserved by a separate **inventory service**, and the result flows back so the order is
**CONFIRMED** or **REJECTED** with a reason. Product lists are cached in **Redis**.

Everything runs with one command: `docker compose up --build`.

## Architecture

```
            ┌──────────────┐  /api/*   ┌─────────────────┐  orders.placed   ┌────────────────────┐
 Browser ──▶│ Angular UI   │──────────▶│ order-service   │─────────────────▶│ inventory-service  │
            │ (nginx :4200)│           │ Spring Boot     │                  │ Spring Boot        │
            └──────────────┘           │ PostgreSQL/Redis│◀─────────────────│ PostgreSQL         │
                                       └─────────────────┘ inventory.stock- └────────────────────┘
                                                             results
```

1. `POST /api/orders` saves the order as `PENDING`.
2. After the DB transaction commits, `orders.placed` is published (key = order id).
3. `inventory-service` reserves stock inside a row lock and records the outcome.
4. It publishes `inventory.stock-results`. `order-service` sets the order to `CONFIRMED` or `REJECTED`.

## Tech stack

| Area | Technology |
|------|-----------|
| Language | Java 25 |
| Framework | Spring Boot 4 (Web MVC, Data JPA, Cache, Actuator), Spring Kafka |
| Messaging | Apache Kafka 4.0 (KRaft mode, no ZooKeeper) |
| Data | PostgreSQL 17, Redis 7 (cache) |
| Frontend | Angular 20 (standalone components, signals), served by nginx |
| Tests | JUnit 5, Mockito |
| Delivery | Docker, Docker Compose, GitHub Actions CI |

## Run it

Requirements: **Docker Desktop** (or Docker Engine + Compose). You do not need Java, Maven or Node installed,
because the Docker builds handle them.

```bash
git clone <your-repo-url>
cd order-event-platform
docker compose up --build
```

Then open:

| What | URL |
|------|-----|
| Web UI | http://localhost:4200 |
| Order API | http://localhost:8080/api/orders |
| Inventory API | http://localhost:8081/api/inventory |
| Health | http://localhost:8080/actuator/health |

**Demo to try:**
1. Place an order for `LAPTOP-PRO`. It goes PENDING, then CONFIRMED, and stock drops from 5 to 4.
2. Order `MECH-KEYBOARD`. Its stock starts at 0, so it is REJECTED with "Insufficient stock".
3. Order `MONITOR-27` with quantity 3. Stock is only 2, so it is REJECTED.

Stop everything with `docker compose down` (add `-v` to also delete the database volume).

## Run without Docker (development)

Start the infrastructure only, then run the services from your IDE or the terminal:

```bash
docker compose up -d postgres redis kafka
cd order-service && mvn spring-boot:run          # port 8080
cd inventory-service && mvn spring-boot:run      # port 8081
cd frontend && npm install && npm start          # port 4200, proxies /api to the services
```

Requires JDK 25 and Maven 3.9+ for the Java services, Node 22+ for the frontend.

## Tests

```bash
cd order-service && mvn verify
cd inventory-service && mvn verify
cd frontend && npm install && npm run build
```

CI (`.github/workflows/ci.yml`) runs all of these on every push and pull request.

## Design decisions

- **Publish after commit.** `OrderEventPublisher` uses `@TransactionalEventListener(AFTER_COMMIT)`. Without this,
  inventory could reply before the order row is visible, and the order would stay PENDING forever.
- **Idempotent consumers.** `inventory-service` stores each order's result in `processed_reservations`.
  A redelivered Kafka message returns the stored result instead of reserving stock twice.
- **No double-selling.** Stock is read with a `PESSIMISTIC_WRITE` lock, so two orders for the last unit cannot both succeed.
- **Caching.** `GET /api/products` is cached in Redis for 10 minutes (`@Cacheable`).
- **Event contracts.** Each service has its own copy of `OrderPlacedEvent` and `StockReservationResult`.
  The JSON fields must match. Services stay independent with no shared library.

## Known limitations (good next steps)

- **Transactional outbox.** The "publish after commit" approach still loses an event if the app crashes
  right after commit and before sending. A transactional outbox table would close that gap.
- **No authentication.** Add Spring Security with JWT, as in the `task-manager-app` project.
- **Schema changes use `ddl-auto: update`.** Move to Flyway migrations for production.
- **Single Kafka broker and single partition.** Fine for a demo; production needs replication.

## Project structure

```
order-event-platform
├── docker-compose.yml
├── infra/postgres-init/            # creates inventory_db on first start
├── .github/workflows/ci.yml        # build + test on push / PR
├── order-service/                  # Spring Boot: orders, products, Kafka producer + listener
│   ├── Dockerfile
│   └── src/main/java/com/pratham/orders
│       ├── domain/                 # JPA entities + repositories
│       ├── service/                # business logic, Redis-cached catalog
│       ├── messaging/              # events, publisher, result listener
│       └── web/                    # REST controllers
├── inventory-service/              # Spring Boot: stock, Kafka consumer + producer
│   └── src/main/java/com/pratham/inventory
└── frontend/                       # Angular 20 UI
    ├── nginx.conf                  # serves the UI and proxies /api
    └── src/app/                    # app.ts, api.service.ts, models.ts
```
