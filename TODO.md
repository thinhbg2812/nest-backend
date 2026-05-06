# NestJS Backend Learning Roadmap

## 1. NestJS Fundamentals

- [x] Project setup (`nest new`)
- [x] Module, Controller, Service — kiến trúc cơ bản
- [x] Dependency Injection (DI) — `@Injectable()`, `@Inject()`
- [x] Resource generator (`nest g resource`) <!-- https://docs.nestjs.com/recipes/crud-generator#generating-a-new-resource -->
- [ ] Providers — custom providers, `useFactory`, `useValue`, `useClass`
- [ ] Lifecycle hooks — `onModuleInit`, `onModuleDestroy`

## 2. REST API & Validation

- [x] CRUD endpoints — `@Get`, `@Post`, `@Patch`, `@Delete`
- [x] DTO pattern — Data Transfer Object
- [x] Request validation — `class-validator` + `ValidationPipe`
- [ ] Response serialization — `class-transformer` + `@Exclude()`, `@Expose()`
- [ ] Custom decorators — `@CurrentUser()`, `@Public()`
- [ ] Interceptors — transform response format (wrap in `{ data, message }`)
- [ ] Exception filters — custom error handling
- [ ] Pipes — custom transform/validation pipes

## 3. Database & TypeORM

- [x] TypeORM setup + PostgreSQL
- [x] Entity — `@Entity()`, `@Column()`, `@PrimaryGeneratedColumn()`
- [x] Repository pattern — `Repository<T>`, `create()`, `save()`
- [ ] Relations — `@OneToMany`, `@ManyToOne`, `@ManyToMany`
- [ ] Eager vs Lazy loading
- [ ] QueryBuilder — complex queries
- [ ] Migrations — `typeorm migration:generate`, `migration:run`
- [ ] Transactions — `DataSource.transaction()`
- [ ] Pagination — offset/cursor based
- [ ] Soft delete — `@DeleteDateColumn()`

## 4. Authentication & Authorization

- [ ] Passport.js integration — `@nestjs/passport`
- [ ] Local strategy — email/password login
- [ ] JWT strategy — access token + refresh token
- [ ] Guards — `@UseGuards()`, `AuthGuard`, `RolesGuard`
- [ ] Role-based access control (RBAC) — `@Roles('admin')`
- [ ] Password hashing — `bcrypt`
- [ ] Registration flow + email verification (optional)

## 5. Configuration & Environment

- [x] `@nestjs/config` — `.env` loading
- [x] `ConfigService` — inject config values
- [ ] Config validation — validate `.env` with `class-validator`
- [ ] Multiple environments — dev, staging, production
- [ ] Config namespaces — group related configs

## 6. Error Handling & Logging

- [ ] Built-in exceptions — `NotFoundException`, `ForbiddenException`
- [ ] Global exception filter
- [ ] Custom exceptions
- [ ] Logger — built-in `Logger` service
- [ ] External logger — Winston / Pino integration

## 7. Security

- [ ] CORS configuration
- [ ] Helmet — HTTP security headers
- [ ] Rate limiting — `@nestjs/throttler`
- [ ] CSRF protection
- [ ] Input sanitization

## 8. File Upload

- [ ] `@nestjs/platform-express` + Multer
- [ ] File validation — size, type
- [ ] Upload to cloud storage (S3 / Cloudinary)

## 9. Caching

- [ ] In-memory cache — `@nestjs/cache-manager`
- [ ] Redis cache
- [ ] Cache interceptor — `@CacheKey()`, `@CacheTTL()`

## 10. Task Scheduling & Queues

- [ ] Cron jobs — `@nestjs/schedule`, `@Cron()`
- [ ] Message queues — Bull + Redis (`@nestjs/bullmq`)
- [ ] Background jobs — email sending, image processing

## 11. Real-time Communication

- [ ] WebSocket gateway — `@nestjs/websockets`
- [ ] Socket.IO integration
- [ ] Server-Sent Events (SSE)

## 12. Testing

- [ ] Unit tests — Jest + `@nestjs/testing`
- [ ] Mocking — providers, repositories
- [ ] E2E tests — Supertest
- [ ] Test database — in-memory or test container

## 13. API Documentation

- [ ] Swagger / OpenAPI — `@nestjs/swagger`
- [ ] `@ApiTags()`, `@ApiOperation()`, `@ApiResponse()`
- [ ] DTO decorators — `@ApiProperty()`

## 14. Deployment & DevOps

- [ ] Docker — Dockerfile + docker-compose (app + postgres)
- [ ] Health checks — `@nestjs/terminus`
- [ ] CI/CD pipeline — GitHub Actions
- [ ] PM2 / cluster mode (production)
- [ ] Environment variables management

## 15. Advanced (Optional)

- [ ] Microservices — `@nestjs/microservices`
- [ ] GraphQL — `@nestjs/graphql`
- [ ] CQRS pattern — Command Query Responsibility Segregation
- [ ] Event-driven architecture — `EventEmitter2`
- [ ] Monorepo — NestJS workspaces
