# NestJS Chat Application — Learning Roadmap

> 🎯 **Mục tiêu:** Xây dựng **Chat Application API** hoàn chỉnh bằng NestJS
>
> Mỗi section học 1 chủ đề NestJS, áp dụng trực tiếp vào app.
> Lesson files nằm trong `lessons/`.
> Kiến thức tổng quan đã học: [00-overview-cheat-sheet.md](lessons/00-overview-cheat-sheet.md)

---

## 1. NestJS Fundamentals

> 🔨 **Xây:** Nền tảng project, cấu trúc modules cho Chat App

- [x] Project setup (`nest new`)
- [x] Module, Controller, Service — kiến trúc cơ bản
- [x] Dependency Injection (DI) — `@Injectable()`, `@Inject()`
- [x] Resource generator (`nest g resource`) <!-- https://docs.nestjs.com/recipes/crud-generator#generating-a-new-resource -->
- [ ] Providers — custom providers, `useFactory`, `useValue`, `useClass` → [Lesson 01](lessons/01-providers-custom-providers.md)
- [ ] Lifecycle hooks — `onModuleInit`, `onModuleDestroy` → Lesson 02

## 2. REST API & Validation

> 🔨 **Xây:** API cho Users, Conversations, Messages — validate input

- [x] CRUD endpoints — `@Get`, `@Post`, `@Patch`, `@Delete`
- [x] DTO pattern — Data Transfer Object
- [x] Request validation — `class-validator` + `ValidationPipe`
- [ ] Response serialization — `class-transformer` + `@Exclude()`, `@Expose()` → Lesson 03
- [ ] Custom decorators — `@CurrentUser()`, `@Public()` → Lesson 04
- [ ] Interceptors — transform response format (wrap in `{ data, message }`) → Lesson 05
- [ ] Exception filters — custom error handling → Lesson 06
- [ ] Pipes — custom transform/validation pipes → Lesson 07

## 3. Database & TypeORM

> 🔨 **Xây:** Schema cho User ↔ Conversation ↔ Message ↔ Attachment

- [x] TypeORM setup + PostgreSQL
- [x] Entity — `@Entity()`, `@Column()`, `@PrimaryGeneratedColumn()`
- [x] Repository pattern — `Repository<T>`, `create()`, `save()`
- [ ] Relations — `@OneToMany`, `@ManyToOne`, `@ManyToMany` → Lesson 08
  - User ↔ Conversation (ManyToMany — members)
  - Conversation ↔ Message (OneToMany)
  - Message ↔ User (ManyToOne — sender)
- [ ] Eager vs Lazy loading → Lesson 09
- [ ] QueryBuilder — complex queries → Lesson 10
  - Search messages, filter conversations
- [ ] Migrations — `typeorm migration:generate`, `migration:run` → Lesson 11
- [ ] Transactions — `DataSource.transaction()` → Lesson 12
  - Tạo conversation + thêm members trong 1 transaction
- [ ] Pagination — cursor-based → Lesson 13
  - Load message history (cursor = last message ID)
- [ ] Soft delete — `@DeleteDateColumn()` → Lesson 14
  - Xoá message → hiện "tin nhắn đã bị xoá"

## 4. Authentication & Authorization

> 🔨 **Xây:** Login/Register, JWT tokens, bảo vệ routes, phân quyền trong conversation

- [ ] Passport.js integration — `@nestjs/passport` → Lesson 15
- [ ] Local strategy — email/password login → Lesson 15
- [ ] JWT strategy — access token + refresh token → Lesson 16
- [ ] Guards — `@UseGuards()`, `AuthGuard`, `RolesGuard` → Lesson 17
- [ ] Role-based access control (RBAC) — `@Roles('admin')` → Lesson 17
  - Conversation roles: owner, admin, member
- [ ] Password hashing — `bcrypt` → Lesson 15
- [ ] Registration flow + email verification (optional) → Lesson 18

## 5. Configuration & Environment

> 🔨 **Xây:** Config cho JWT secrets, DB, Redis, file upload limits

- [x] `@nestjs/config` — `.env` loading
- [x] `ConfigService` — inject config values
- [ ] Config validation — validate `.env` with `class-validator` → Lesson 19
- [ ] Multiple environments — dev, staging, production → Lesson 19
- [ ] Config namespaces — group related configs → Lesson 19

## 6. Error Handling & Logging

> 🔨 **Xây:** Error handling cho chat API, logging cho debug

- [ ] Built-in exceptions — `NotFoundException`, `ForbiddenException` → Lesson 20
- [ ] Global exception filter → Lesson 20
- [ ] Custom exceptions → Lesson 20
  - `ConversationNotFoundException`, `NotAMemberException`
- [ ] Logger — built-in `Logger` service → Lesson 21
- [ ] External logger — Winston / Pino integration → Lesson 21

## 7. Security

> 🔨 **Xây:** Bảo mật API — rate limit messages, CORS cho frontend

- [ ] CORS configuration → Lesson 22
- [ ] Helmet — HTTP security headers → Lesson 22
- [ ] Rate limiting — `@nestjs/throttler` → Lesson 22
  - Giới hạn gửi message (vd: 30 msg/phút)
- [ ] CSRF protection → Lesson 22
- [ ] Input sanitization → Lesson 22

## 8. File Upload

> 🔨 **Xây:** Gửi ảnh, file đính kèm trong chat

- [ ] `@nestjs/platform-express` + Multer → Lesson 23
- [ ] File validation — size, type → Lesson 23
- [ ] Upload to cloud storage (S3 / Cloudinary) → Lesson 24

## 9. Caching

> 🔨 **Xây:** Cache online status, last seen, conversation list

- [ ] In-memory cache — `@nestjs/cache-manager` → Lesson 25
- [ ] Redis cache → Lesson 25
  - User online status, last seen timestamp
- [ ] Cache interceptor — `@CacheKey()`, `@CacheTTL()` → Lesson 25

## 10. Task Scheduling & Queues

> 🔨 **Xây:** Push notification queue, cleanup old messages

- [ ] Cron jobs — `@nestjs/schedule`, `@Cron()` → Lesson 26
  - Cleanup expired sessions, update "last seen"
- [ ] Message queues — Bull + Redis (`@nestjs/bullmq`) → Lesson 27
- [ ] Background jobs — email sending, push notification → Lesson 27

## 11. Real-time Communication ⭐

> 🔨 **Xây:** Core feature — real-time messaging, typing indicators, online status

- [ ] WebSocket gateway — `@nestjs/websockets` → Lesson 28
- [ ] Socket.IO integration → Lesson 28
  - Real-time messages, typing indicators, read receipts
- [ ] Server-Sent Events (SSE) → Lesson 29

## 12. Testing

> 🔨 **Xây:** Test CRUD, auth flow, WebSocket events

- [ ] Unit tests — Jest + `@nestjs/testing` → Lesson 30
- [ ] Mocking — providers, repositories → Lesson 30
- [ ] E2E tests — Supertest → Lesson 31
- [ ] Test database — in-memory or test container → Lesson 31

## 13. API Documentation

> 🔨 **Xây:** Swagger docs cho toàn bộ Chat API

- [ ] Swagger / OpenAPI — `@nestjs/swagger` → Lesson 32
- [ ] `@ApiTags()`, `@ApiOperation()`, `@ApiResponse()` → Lesson 32
- [ ] DTO decorators — `@ApiProperty()` → Lesson 32

## 14. Deployment & DevOps

> 🔨 **Xây:** Docker cho app + postgres + redis, CI/CD

- [ ] Docker — Dockerfile + docker-compose (app + postgres + redis) → Lesson 33
- [ ] Health checks — `@nestjs/terminus` → Lesson 33
- [ ] CI/CD pipeline — GitHub Actions → Lesson 34
- [ ] PM2 / cluster mode (production) → Lesson 34
- [ ] Environment variables management → Lesson 34

## 15. Advanced (Optional)

> 🔨 **Xây:** Mở rộng Chat App — microservices, event-driven

- [ ] Microservices — `@nestjs/microservices`
- [ ] GraphQL — `@nestjs/graphql` (subscriptions cho real-time)
- [ ] CQRS pattern — Command Query Responsibility Segregation
- [ ] Event-driven architecture — `EventEmitter2`
- [ ] Monorepo — NestJS workspaces
