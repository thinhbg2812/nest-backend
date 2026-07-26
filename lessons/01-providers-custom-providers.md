# Lesson 01: Providers — Custom Providers

> **Roadmap:** NestJS Fundamentals → Providers
> **Mục tiêu Chat App:** Tạo các provider cấu hình cho Chat Application

---

## 🎯 Sau bài này, bạn sẽ biết

1. Provider là gì, khác gì so với Service bình thường
2. 4 loại custom provider: `useValue`, `useClass`, `useFactory`, `useExisting`
3. Khi nào dùng loại nào
4. Áp dụng vào Chat App

---

## 1. Provider là gì?

**Provider = bất kỳ thứ gì được quản lý bởi DI container.**

Bạn đã biết dạng đơn giản nhất — Service:

```typescript
@Injectable()
export class UsersService { ... }
```

Đăng ký trong module:

```typescript
@Module({
  providers: [UsersService],
})
```

Nhưng `providers: [UsersService]` chỉ là **cú pháp rút gọn**. Dạng đầy đủ:

```typescript
providers: [
  {
    provide: UsersService,   // ← Token: "khóa" để tìm kiếm trong container
    useClass: UsersService,  // ← Value: class thực tế sẽ được tạo instance
  },
]
```

> 💡 **Token** = tên định danh. Có thể là **class**, **string**, hoặc **Symbol**.
> Khi bạn viết `constructor(private usersService: UsersService)`, NestJS dùng `UsersService` (class) làm token để tìm trong container.

---

## 2. `useValue` — Inject một giá trị cố định

Dùng khi bạn muốn inject **giá trị tĩnh**: object, string, số, mock...

### Ví dụ: Chat App config

```typescript
// src/common/constants/chat.constants.ts
export const CHAT_CONFIG_TOKEN = Symbol('CHAT_CONFIG');

export const CHAT_CONFIG = {
  maxMessageLength: 2000,
  maxFileSize: 10 * 1024 * 1024,  // 10MB
  maxMembersPerConversation: 100,
  messageRateLimit: 30,            // 30 messages/minute
  supportedFileTypes: ['image/png', 'image/jpeg', 'application/pdf'],
};

export type ChatConfig = typeof CHAT_CONFIG;
```

```typescript
// src/app.module.ts
import { CHAT_CONFIG, CHAT_CONFIG_TOKEN } from './common/constants/chat.constants';

@Module({
  providers: [
    {
      provide: CHAT_CONFIG_TOKEN,   // ← Token (Symbol)
      useValue: CHAT_CONFIG,        // ← Giá trị inject
    },
  ],
})
export class AppModule {}
```

```typescript
// Inject trong service
import { CHAT_CONFIG_TOKEN, ChatConfig } from '../common/constants/chat.constants';

@Injectable()
export class MessagesService {
  constructor(
    @Inject(CHAT_CONFIG_TOKEN) private readonly chatConfig: ChatConfig,
  ) {}

  async sendMessage(content: string) {
    if (content.length > this.chatConfig.maxMessageLength) {
      throw new BadRequestException(
        `Message tối đa ${this.chatConfig.maxMessageLength} ký tự`,
      );
    }
    // ...
  }
}
```

### Khi nào dùng `useValue`?

- ✅ Config objects, hằng số
- ✅ Mock service trong unit tests
- ✅ External library instances đã tạo sẵn

---

## 3. `useClass` — Swap implementation theo điều kiện

Dùng khi cùng 1 token nhưng muốn **dùng class khác nhau** tuỳ điều kiện.

### Ví dụ: Notification service — dev vs production

Trong Chat App, khi có tin nhắn mới → gửi notification. Nhưng dev thì chỉ cần log ra console, production mới gửi thật (Firebase, OneSignal...).

```typescript
// src/common/interfaces/notification.interface.ts
export interface INotificationService {
  send(userId: number, title: string, body: string): Promise<void>;
}

export const NOTIFICATION_TOKEN = Symbol('NOTIFICATION_SERVICE');
```

```typescript
// src/notifications/dev-notification.service.ts
@Injectable()
export class DevNotificationService implements INotificationService {
  private readonly logger = new Logger(DevNotificationService.name);

  async send(userId: number, title: string, body: string) {
    this.logger.debug(`[DEV] Notification → User #${userId}: ${title} - ${body}`);
    // Không gửi thật, chỉ log
  }
}

// src/notifications/prod-notification.service.ts
@Injectable()
export class ProdNotificationService implements INotificationService {
  async send(userId: number, title: string, body: string) {
    // Gửi push notification thật qua Firebase/OneSignal
    await firebase.messaging().send({
      token: await this.getUserToken(userId),
      notification: { title, body },
    });
  }
}
```

```typescript
// src/app.module.ts
@Module({
  providers: [
    {
      provide: NOTIFICATION_TOKEN,
      useClass:
        process.env.NODE_ENV === 'production'
          ? ProdNotificationService
          : DevNotificationService,
    },
  ],
})
export class AppModule {}
```

```typescript
// Sử dụng trong MessagesService
@Injectable()
export class MessagesService {
  constructor(
    @Inject(NOTIFICATION_TOKEN)
    private readonly notificationService: INotificationService,
  ) {}

  async sendMessage(conversationId: number, senderId: number, content: string) {
    const message = await this.saveMessage(conversationId, senderId, content);

    // Gửi notification cho các thành viên khác
    const members = await this.getOtherMembers(conversationId, senderId);
    for (const member of members) {
      await this.notificationService.send(
        member.id,
        'Tin nhắn mới',
        `${message.sender.firstName}: ${content}`,
      );
    }

    return message;
  }
}
```

### Khi nào dùng `useClass`?

- ✅ Swap implementation giữa dev/prod
- ✅ Strategy pattern (chọn algorithm tại runtime)
- ✅ Thay implementation mà consumer không cần sửa code

---

## 4. `useFactory` — Tạo provider với logic phức tạp

Dùng khi cần **async**, **logic phức tạp**, hoặc **phụ thuộc provider khác**.

### Bạn đã dùng `useFactory` rồi!

Trong [app.module.ts](file:///Users/thinhbui/Code/studies/nest-backend/src/app.module.ts):

```typescript
TypeOrmModule.forRootAsync({
  inject: [ConfigService],                      // ← Inject dependency vào factory
  useFactory: (config: ConfigService) => ({      // ← Factory function
    type: 'postgres',
    host: config.get<string>('DB_HOST'),
    // ...
  }),
}),
```

### Ví dụ: Redis client cho Chat App

Chat App cần Redis cho nhiều thứ: cache online status, pub/sub messages, store sessions.

```typescript
// src/common/constants/injection-tokens.ts
export const REDIS_CLIENT_TOKEN = Symbol('REDIS_CLIENT');
```

```typescript
// src/app.module.ts
import { createClient } from 'redis';

@Module({
  providers: [
    {
      provide: REDIS_CLIENT_TOKEN,
      inject: [ConfigService],                    // ← Dependencies
      useFactory: async (config: ConfigService) => {  // ← Async factory
        const client = createClient({
          url: config.get<string>('REDIS_URL'),
        });
        await client.connect();                   // ← Async operation
        return client;                            // ← Giá trị được inject
      },
    },
  ],
  exports: [REDIS_CLIENT_TOKEN],  // ← Export để module khác dùng
})
export class AppModule {}
```

```typescript
// Inject Redis client
@Injectable()
export class OnlineStatusService {
  constructor(
    @Inject(REDIS_CLIENT_TOKEN) private readonly redis: RedisClientType,
  ) {}

  async setOnline(userId: number) {
    await this.redis.set(`user:${userId}:online`, 'true', { EX: 300 });
  }

  async isOnline(userId: number): Promise<boolean> {
    const status = await this.redis.get(`user:${userId}:online`);
    return status === 'true';
  }
}
```

### Khi nào dùng `useFactory`?

- ✅ Async initialization (kết nối DB, Redis, external service)
- ✅ Logic phức tạp, conditional
- ✅ Phụ thuộc provider khác (qua `inject: []`)

---

## 5. `useExisting` — Alias cho provider đã tồn tại

Dùng khi muốn **nhiều token trỏ tới cùng 1 instance**.

```typescript
@Module({
  providers: [
    UsersService,
    {
      provide: 'USER_FINDER',
      useExisting: UsersService,  // ← Trỏ tới cùng instance
    },
  ],
})
```

Cả `UsersService` và `'USER_FINDER'` đều inject **cùng 1 instance**.

### Khi nào dùng?

- ✅ Tạo alias (backward compatibility)
- ✅ Expose service dưới interface token khác

---

## 6. Tổng kết

| Type           | Dùng khi                        | Ví dụ trong Chat App              |
| -------------- | ------------------------------- | --------------------------------- |
| `useValue`     | Giá trị tĩnh, config           | Chat config, rate limits          |
| `useClass`     | Swap implementation theo env    | Dev vs Prod notification service  |
| `useFactory`   | Async, logic phức tạp          | Redis client, WebSocket adapter   |
| `useExisting`  | Alias cho provider đã có       | Backward-compatible tokens        |

---

## 7. Best Practice: Quản lý tokens

Tạo file tập trung tất cả injection tokens:

```typescript
// src/common/constants/injection-tokens.ts
export const CHAT_CONFIG_TOKEN = Symbol('CHAT_CONFIG');
export const NOTIFICATION_TOKEN = Symbol('NOTIFICATION_SERVICE');
export const REDIS_CLIENT_TOKEN = Symbol('REDIS_CLIENT');
```

> 💡 Dùng `Symbol()` thay vì string để tránh trùng tên giữa các module.

---

## 📝 Bài tập áp dụng

### Bài 1: Tạo Chat Config Provider (`useValue`)

1. Tạo file `src/common/constants/chat.constants.ts`
2. Định nghĩa `CHAT_CONFIG_TOKEN` và `CHAT_CONFIG` object
3. Đăng ký trong `AppModule` với `useValue`
4. Inject vào `AppService` và tạo method `getChatConfig()`
5. Tạo endpoint `GET /api/config` trả về config

### Bài 2: Tạo Notification Provider (`useClass`)

1. Tạo interface `INotificationService`
2. Tạo `DevNotificationService` (log ra console)
3. Tạo `ProdNotificationService` (log format JSON)
4. Dùng `useClass` chọn theo `NODE_ENV`
5. Inject vào `UsersService`, gọi khi tạo user mới

### Bài 3: Tạo Greeting Factory (`useFactory`)

1. Tạo provider `GREETING_MESSAGE` dùng `useFactory`
2. Inject `ConfigService` để đọc `APP_NAME` từ `.env`
3. Return `"Welcome to {APP_NAME} Chat!"`
4. Inject vào `AppService`, trả về ở `GET /`

---

## 🔗 Tài liệu tham khảo

- [NestJS Docs — Custom Providers](https://docs.nestjs.com/fundamentals/custom-providers)
- [NestJS Docs — Async Providers](https://docs.nestjs.com/fundamentals/async-providers)

---

> **Bài tiếp theo:** [Lesson 02 — Lifecycle Hooks](./02-lifecycle-hooks.md) (`onModuleInit`, `onModuleDestroy`)
> Sẽ dùng để quản lý kết nối Redis/WebSocket khi app start/stop.
