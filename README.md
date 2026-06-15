# shortly-api

A production-quality URL Shortener API built with NestJS, Prisma, PostgreSQL, Docker, and TypeScript.

## Architecture

- **Modular NestJS**: Separated logic into `HealthModule`, `LinksModule`, and `PrismaModule`.
- **Validation**: Global `ValidationPipe` for incoming request payloads with `class-validator`.
- **Exception Handling**: Global `HttpExceptionFilter` for uniform error responses.
- **Logging**: Global `LoggingInterceptor` for tracking request timing and status.
- **Rate Limiting**: Configured `ThrottlerModule` to prevent abuse on link creation endpoints.
- **Database**: Prisma ORM connecting to PostgreSQL with models `Link` and `Click`.

## Running Locally

1. **Environment setup**
   Copy the example environment variables:
   ```bash
   cp .env.example .env
   ```

2. **Docker Compose (PostgreSQL)**
   Start the database via Docker:
   ```bash
   docker-compose up -d shortly

3. **Database Migration**
   Initialize the database schema:
   ```bash
   npx prisma db push
   ```

4. **Install & Run**
   ```bash
   npm install
   npm run start:dev
   ```

## Running completely in Docker

You can spin up both the API and the Database together:
```bash
docker-compose up -d
```

## API Documentation

Swagger API documentation is automatically generated and accessible when the application is running. You can view and interact with the endpoints by visiting:
```
http://localhost:8080/doc
```

## API Endpoints

### `GET /health`
Returns system health and database connectivity status.

### `POST /api/links`
Create a new shortened link.

**Body:**
```json
{
  "targetUrl": "https://example.com",
  "expiresAt": "2026-12-31T23:59:59Z"
}
```

### `GET /api/links`
List all generated short links.

### `DELETE /api/links/:slug`
Delete a short link by its slug.

### `GET /:slug`
Redirects to the `targetUrl`. Tracks the click and saves the `userAgent` in the database. Returns `404` if the slug is not found, or `410 Gone` if it has expired.

## Testing

Run unit tests for the service layer:
```bash
npm run test
```
