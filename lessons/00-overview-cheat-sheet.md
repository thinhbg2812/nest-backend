# Tổng quan kiến thức NestJS — Cheat Sheet

> Tổng hợp nhanh các khái niệm cơ bản đã học, dùng để tra cứu khi cần.

---

## 1. Kiến trúc NestJS — Module / Controller / Service

NestJS tổ chức code theo **module**, mỗi module gom nhóm các thành phần liên quan.

```
AppModule (root)
├── AppController    ← Xử lý HTTP request
├── AppService       ← Business logic
└── UsersModule      ← Feature module
    ├── UsersController
    ├── UsersService
    └── User (Entity)
```

### Module (`@Module()`)

Module là **đơn vị tổ chức** của NestJS. Mỗi app có ít nhất 1 root module (`AppModule`).

```typescript
@Module({
  imports: [],      // Các module khác mà module này phụ thuộc
  controllers: [],  // Các controller thuộc module này
  providers: [],    // Các service/provider thuộc module này
  exports: [],      // Các provider cho phép module khác dùng
})
export class UsersModule {}
```

**Trong project:**
- [app.module.ts](file:///Users/thinhbui/Code/studies/nest-backend/src/app.module.ts) — Root module, import `ConfigModule`, `TypeOrmModule`, `UsersModule`
- [users.module.ts](file:///Users/thinhbui/Code/studies/nest-backend/src/users/users.module.ts) — Feature module cho Users

### Controller (`@Controller()`)

Controller **nhận HTTP request** và trả response. Không chứa business logic.

```typescript
@Controller('users')  // ← Route prefix: /api/users
export class UsersController {
  constructor(private readonly usersService: UsersService) {}
  //          ↑ NestJS tự inject UsersService vào

  @Post()
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get()
  findAll(@Query() query: FindUsersDto) {
    return this.usersService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) { ... }

  @Delete(':id')
  remove(@Param('id') id: string) { ... }
}
```

| Decorator   | Ý nghĩa                              |
| ----------- | ------------------------------------- |
| `@Get()`    | HTTP GET                              |
| `@Post()`   | HTTP POST                             |
| `@Patch()`  | HTTP PATCH (cập nhật 1 phần)          |
| `@Delete()` | HTTP DELETE                            |
| `@Body()`   | Lấy request body                      |
| `@Param()`  | Lấy route params (`:id`)             |
| `@Query()`  | Lấy query string (`?page=1&limit=10`) |

**Trong project:** [users.controller.ts](file:///Users/thinhbui/Code/studies/nest-backend/src/users/users.controller.ts)

### Service (`@Injectable()`)

Service chứa **business logic**. Được inject vào controller (hoặc service khác) qua constructor.

#### `@Injectable()` là gì?

`@Injectable()` là một **decorator** báo cho NestJS biết: *"class này có thể được quản lý bởi DI container"*.

Khi bạn gắn `@Injectable()`, TypeScript sẽ **sinh ra metadata** (thông tin) về constructor parameters của class đó tại thời điểm compile. NestJS dùng metadata này để biết class cần những dependency nào → tự tìm và inject vào.

```typescript
// Không có @Injectable() → NestJS KHÔNG biết class này cần gì
class MyService {
  constructor(private repo: Repository<User>) {}
  // NestJS: "tôi không có metadata, không biết inject gì" ❌
}

// Có @Injectable() → NestJS đọc được metadata
@Injectable()
class MyService {
  constructor(private repo: Repository<User>) {}
  // NestJS: "à, class này cần Repository<User>, để tôi inject" ✅
}
```

> 💡 **Ghi nhớ đơn giản:**
> - `@Injectable()` = "tôi có thể được **inject vào** nơi khác, và tôi cũng có thể **nhận** dependency"
> - Không có `@Injectable()` = class bình thường, NestJS không quản lý
> - **Controller** không cần `@Injectable()` vì `@Controller()` đã tự động bao gồm chức năng tương tự

```typescript
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const user = this.usersRepository.create(createUserDto);
    return await this.usersRepository.save(user);
  }
}
```

**Trong project:** [users.service.ts](file:///Users/thinhbui/Code/studies/nest-backend/src/users/users.service.ts)

---

## 2. Dependency Injection (DI)

### DI là gì?

**Dependency Injection** là design pattern trong đó một object **không tự tạo** dependency của mình, mà **nhận từ bên ngoài**.

```typescript
// ❌ KHÔNG có DI — tự tạo dependency (tight coupling)
class UsersController {
  private usersService: UsersService;

  constructor() {
    // Controller phải biết cách tạo UsersService
    // Nếu UsersService cần Repository → phải tạo Repository trước
    // Nếu Repository cần DataSource → phải tạo DataSource trước
    // → Rất khó quản lý, khó test
    const dataSource = new DataSource({...});
    const repo = new Repository(dataSource);
    this.usersService = new UsersService(repo);
  }
}

// ✅ CÓ DI — nhận dependency từ bên ngoài (loose coupling)
class UsersController {
  // NestJS tự tạo UsersService và đưa vào đây
  constructor(private readonly usersService: UsersService) {}
}
```

### Tại sao cần DI?

| Vấn đề khi KHÔNG có DI | DI giải quyết |
|------------------------|---------------|
| Class A tạo class B → tight coupling | A chỉ khai báo "tôi cần B", framework lo phần còn lại |
| Muốn test → phải tạo real dependencies | Dễ dàng inject mock/fake thay thế |
| Đổi implementation → sửa nhiều nơi | Đổi ở 1 chỗ (module), tất cả nơi dùng tự cập nhật |
| Quản lý lifecycle phức tạp | Framework quản lý tạo/hủy instance |

### NestJS DI Container — Hoạt động thế nào?

```
                    ┌─────────────────────────────┐
                    │       DI Container           │
                    │  (IoC Container / Injector)  │
                    │                              │
                    │  Registry:                   │
                    │  ┌────────────┬────────────┐ │
                    │  │   Token    │  Instance   │ │
                    │  ├────────────┼────────────┤ │
                    │  │ AppService │ <instance>  │ │
                    │  │ UsersService│ <instance> │ │
                    │  │ Repository │ <instance>  │ │
                    │  └────────────┴────────────┘ │
                    └─────────────────────────────┘
                         ▲                 │
           Đăng ký       │                 │  Inject
    ───────────────────  │                 ▼
```

**Quy trình 4 bước:**

```
Bước 1: ĐĂNG KÝ — @Injectable() đánh dấu class có thể inject được
         ┌──────────────────────────┐
         │ @Injectable()            │
         │ export class UsersService│
         └──────────────────────────┘

Bước 2: KHAI BÁO — Module đăng ký provider vào container
         ┌──────────────────────────┐
         │ @Module({                │
         │   providers: [UsersService]
         │ })                       │
         └──────────────────────────┘

Bước 3: PHÂN TÍCH — NestJS đọc constructor, xác định dependencies
         ┌──────────────────────────────────────┐
         │ constructor(                         │
         │   private usersService: UsersService │ ← NestJS: "à, cần UsersService"
         │ )                                    │
         └──────────────────────────────────────┘

Bước 4: INJECT — Container tạo instance và truyền vào constructor
         ┌──────────────────────────────────────┐
         │ Container tìm token "UsersService"   │
         │ → Tạo instance (nếu chưa có)        │
         │ → Truyền vào constructor             │
         └──────────────────────────────────────┘
```

### Ví dụ thực tế trong project

**Chuỗi DI trong project của bạn:**

```
AppModule
  └── imports: [UsersModule]

UsersModule
  └── imports: [TypeOrmModule.forFeature([User])]  ← Đăng ký Repository<User>
  └── providers: [UsersService]                    ← Đăng ký UsersService
  └── controllers: [UsersController]               ← Đăng ký UsersController
```

```
Khi app khởi động, NestJS giải quyết dependencies theo thứ tự:

1. TypeOrmModule tạo Repository<User> → đưa vào container
2. UsersService cần Repository<User> → container inject vào
3. UsersController cần UsersService → container inject vào
```

Trong code thực tế:

```typescript
// users.service.ts — Nhận Repository<User> qua DI
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)                    // ← Token đặc biệt của TypeORM
    private usersRepository: Repository<User>, // ← Container inject instance vào
  ) {}
}

// users.controller.ts — Nhận UsersService qua DI
@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,  // ← Container inject vào
  ) {}
}
```

### Cách inject — 2 kiểu

**Kiểu 1: Class token** (phổ biến nhất) — Chỉ cần khai báo type

```typescript
// NestJS tự nhận ra "UsersService" là token
constructor(private readonly usersService: UsersService) {}
```

**Kiểu 2: `@Inject()` token** — Khi token là string hoặc Symbol

```typescript
// String token — cần @Inject() tường minh
constructor(@Inject('API_KEY') private apiKey: string) {}

// Symbol token
const MY_TOKEN = Symbol('MY_TOKEN');
constructor(@Inject(MY_TOKEN) private myValue: any) {}

// Token đặc biệt từ thư viện (TypeORM)
constructor(@InjectRepository(User) private repo: Repository<User>) {}
// @InjectRepository(User) = @Inject(getRepositoryToken(User))
```

### Injection Scope — Vòng đời của provider

NestJS có 3 scope cho provider:

| Scope | Ý nghĩa | Instance được tạo |
|-------|---------|-------------------|
| `DEFAULT` (Singleton) | **1 instance duy nhất** cho toàn app | Khi app khởi động |
| `REQUEST` | **1 instance mới** cho mỗi HTTP request | Khi request đến |
| `TRANSIENT` | **1 instance mới** mỗi khi inject | Khi class cần nó |

```typescript
// Mặc định là Singleton — phổ biến nhất
@Injectable()  // scope: Scope.DEFAULT
export class UsersService {}

// Request scope — instance mới mỗi request
@Injectable({ scope: Scope.REQUEST })
export class RequestLoggerService {
  // Mỗi request có instance riêng → có thể lưu request-specific data
}

// Transient — instance mới mỗi lần inject
@Injectable({ scope: Scope.TRANSIENT })
export class HelperService {
  // Mỗi class inject HelperService sẽ nhận instance riêng
}
```

> ⚠️ **Lưu ý:** Dùng `Scope.DEFAULT` (Singleton) trừ khi có lý do cụ thể. Request/Transient scope ảnh hưởng performance vì phải tạo instance liên tục.

### Lỗi thường gặp với DI

**Lỗi 1: Quên `@Injectable()`**
```
Error: Nest can't resolve dependencies of UsersController (?).
```
→ Kiểm tra class có `@Injectable()` chưa.

**Lỗi 2: Quên đăng ký trong `providers`**
```
Error: Nest can't resolve dependencies of UsersController (UsersService).
Please make sure that "UsersService" is available in the current context.
```
→ Thêm `UsersService` vào `providers: []` trong module.

**Lỗi 3: Dùng provider từ module khác nhưng module đó chưa export**
```typescript
// ❌ Module B muốn dùng ServiceA, nhưng ModuleA chưa export
@Module({ providers: [ServiceA] })         // Thiếu exports!
export class ModuleA {}

// ✅ Fix: Export provider
@Module({
  providers: [ServiceA],
  exports: [ServiceA],    // ← Cho phép module khác dùng
})
export class ModuleA {}

// Module B import ModuleA
@Module({
  imports: [ModuleA],     // ← Giờ có thể inject ServiceA
})
export class ModuleB {}
```

**Lỗi 4: Circular dependency (A → B → A)**
```typescript
// ❌ ServiceA inject ServiceB, ServiceB inject ServiceA
// → NestJS không biết tạo cái nào trước

// ✅ Fix: dùng forwardRef()
@Injectable()
export class ServiceA {
  constructor(
    @Inject(forwardRef(() => ServiceB))
    private serviceB: ServiceB,
  ) {}
}
```

---

## 3. Resource Generator (`nest g resource`)

Tạo nhanh CRUD module với đầy đủ files:

```bash
nest g resource users
# Tạo ra:
# src/users/
#   ├── dto/
#   │   ├── create-user.dto.ts
#   │   └── update-user.dto.ts
#   ├── entities/
#   │   └── user.entity.ts
#   ├── users.controller.ts
#   ├── users.module.ts
#   └── users.service.ts
```

---

## 4. DTO Pattern — Data Transfer Object

DTO định nghĩa **shape** của data gửi lên từ client. Dùng kết hợp với `class-validator` để validate.

```typescript
export class CreateUserDto {
  @IsString()
  @IsNotEmpty({ message: 'Tên không được trống' })
  firstName: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
```

**Trong project:**
- [create-user.dto.ts](file:///Users/thinhbui/Code/studies/nest-backend/src/users/dto/create-user.dto.ts)
- [find-user.dto.ts](file:///Users/thinhbui/Code/studies/nest-backend/src/users/dto/find-user.dto.ts)

### Validation (`ValidationPipe`)

Kích hoạt validation toàn app trong `main.ts`:

```typescript
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,  // ← Tự động loại bỏ field không có trong DTO
  }),
);
```

| Validator        | Ý nghĩa                   |
| ---------------- | -------------------------- |
| `@IsString()`    | Phải là string             |
| `@IsNotEmpty()`  | Không được rỗng            |
| `@IsEmail()`     | Phải đúng format email     |
| `@IsOptional()`  | Cho phép undefined/null    |
| `@IsBoolean()`   | Phải là boolean            |
| `@Min(1)`        | Giá trị tối thiểu          |

**Trong project:** [main.ts](file:///Users/thinhbui/Code/studies/nest-backend/src/main.ts) — `ValidationPipe` + `ClassSerializerInterceptor`

---

## 5. TypeORM + PostgreSQL

### Kết nối database

```typescript
// app.module.ts
TypeOrmModule.forRootAsync({
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    type: 'postgres',
    host: config.get<string>('DB_HOST'),
    port: config.get<number>('DB_PORT'),
    username: config.get<string>('DB_USER'),
    password: config.get<string>('DB_PASS'),
    database: config.get<string>('DB_NAME'),
    autoLoadEntities: true,   // Tự load tất cả entity đã đăng ký
    synchronize: true,        // Tự sync schema (CHỈ dùng trong dev!)
  }),
}),
```

### Entity (`@Entity()`)

Entity map trực tiếp tới **table** trong database.

```typescript
@Entity()  // ← Table name: "user"
export class User {
  @PrimaryGeneratedColumn()   // ← Auto-increment primary key
  id: number;

  @Column({ nullable: false })
  firstName: string;

  @Column({ nullable: false, unique: true })
  email: string;

  @Exclude()                  // ← Ẩn khỏi response (class-transformer)
  @Column({ nullable: false })
  password: string;

  @Column({ default: true })
  isActive: boolean;

  @Column({ nullable: true })
  phone?: string;
}
```

| Decorator                  | Ý nghĩa                          |
| -------------------------- | --------------------------------- |
| `@Entity()`                | Đánh dấu class là DB table       |
| `@PrimaryGeneratedColumn()`| Primary key, auto-increment       |
| `@Column()`                | Column trong table                |
| `nullable: true`           | Cho phép NULL                     |
| `unique: true`             | Giá trị unique                    |
| `default: true`            | Giá trị mặc định                  |

**Trong project:** [user.entity.ts](file:///Users/thinhbui/Code/studies/nest-backend/src/users/entities/user.entity.ts)

### Repository Pattern

Đăng ký entity trong module → inject `Repository<T>` để thao tác DB:

```typescript
// Module đăng ký
@Module({
  imports: [TypeOrmModule.forFeature([User])],  // ← Đăng ký entity
})

// Service sử dụng
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,  // ← Inject repository
  ) {}
}
```

| Method                | Ý nghĩa                                        |
| --------------------- | ----------------------------------------------- |
| `.create(dto)`        | Tạo entity instance (chưa lưu DB)              |
| `.save(entity)`       | Lưu vào DB (INSERT hoặc UPDATE)                |
| `.find()`             | SELECT * (lấy tất cả)                          |
| `.findOne({ where })` | SELECT ... WHERE (lấy 1 record)                |
| `.remove(entity)`     | DELETE                                          |
| `.createQueryBuilder()`| Tạo query phức tạp                             |

---

## 6. Config (`@nestjs/config`)

Đọc biến môi trường từ `.env`:

```typescript
// app.module.ts — Đăng ký global
ConfigModule.forRoot({ isGlobal: true })

// Inject trong service
constructor(private configService: ConfigService) {}
this.configService.get<string>('DB_HOST');
```

---

## 7. Cấu trúc project hiện tại

```
src/
├── main.ts                    ← Entry point, bootstrap app
├── app.module.ts              ← Root module
├── app.controller.ts          ← Root controller (GET /)
├── app.service.ts             ← Root service
├── common/                    ← Shared utilities
├── helpers/
│   └── utils.ts               ← hashPassword, comparePassword (bcrypt)
├── scripts/                   ← Seed scripts
└── users/
    ├── dto/
    │   ├── create-user.dto.ts ← Validation cho POST /users
    │   ├── find-user.dto.ts   ← Validation cho GET /users?...
    │   └── update-user.dto.ts
    ├── entities/
    │   └── user.entity.ts     ← DB table mapping
    ├── users.controller.ts    ← HTTP routes
    ├── users.module.ts        ← Feature module
    └── users.service.ts       ← Business logic + DB operations
```

---

## 8. Request Flow (luồng xử lý request)

```
Client gửi POST /api/users { firstName, email, password }
  │
  ▼
main.ts — ValidationPipe kiểm tra body theo CreateUserDto
  │ (nếu invalid → trả 400 Bad Request)
  ▼
UsersController.create(@Body() dto)
  │
  ▼
UsersService.create(dto)
  │ → hashPassword(dto.password)
  │ → usersRepository.create({...dto, password: hashed})
  │ → usersRepository.save(user)
  │
  ▼
ClassSerializerInterceptor → loại bỏ @Exclude() fields (password)
  │
  ▼
Response: { id, firstName, lastName, email, isActive }
```
