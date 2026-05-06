# Authentication: Passport + JWT — Implementation Guide

## Flow tổng quan

```
Register: POST /api/auth/register → hash password → save user → trả JWT
Login:    POST /api/auth/login    → verify password → trả JWT
Profile:  GET  /api/auth/profile  → verify JWT (Guard) → trả user info
```

## Step 1: Install packages

```bash
pnpm add @nestjs/passport @nestjs/jwt passport passport-local passport-jwt bcrypt
pnpm add -D @types/passport-local @types/passport-jwt @types/bcrypt
```

## Step 2: Update `.env`

```env
JWT_SECRET=your-super-secret-key-at-least-32-chars
JWT_EXPIRATION=1d
```

## Step 3: Update User entity

**File:** `src/users/entities/user.entity.ts`

- Đổi `email` từ `nullable: true` → `unique: true, nullable: false`
- Thêm `password` column

```typescript
@Column({ unique: true })
email: string;

@Column()
password: string;
```

## Step 4: Update Users service

**File:** `src/users/users.service.ts`

Thêm method tìm user bằng email:

```typescript
findByEmail(email: string) {
  return this.usersRepository.findOne({ where: { email } });
}
```

## Step 5: Export UsersService

**File:** `src/users/users.module.ts`

```typescript
@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],        // ← thêm dòng này
})
```

## Step 6: Create Auth DTOs

**File:** `src/auth/dto/register.dto.ts`

```typescript
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @IsNotEmpty()
  firstName: string;

  @IsString()
  @IsNotEmpty()
  lastName: string;
}
```

**File:** `src/auth/dto/login.dto.ts`

```typescript
import { IsEmail, IsString } from 'class-validator';

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}
```

## Step 7: Create Auth Service

**File:** `src/auth/auth.service.ts`

```typescript
import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    // 1. Check if email exists
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Email already exists');
    }

    // 2. Hash password
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    // 3. Create user
    const user = await this.usersService.create({
      ...dto,
      password: hashedPassword,
    });

    // 4. Return JWT
    const payload = { sub: user.id, email: user.email };
    return { access_token: this.jwtService.sign(payload) };
  }

  async validateUser(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (user && (await bcrypt.compare(password, user.password))) {
      const { password, ...result } = user;
      return result;
    }
    return null;
  }

  login(user: any) {
    const payload = { sub: user.id, email: user.email };
    return { access_token: this.jwtService.sign(payload) };
  }
}
```

## Step 8: Create Local Strategy

**File:** `src/auth/strategies/local.strategy.ts`

Passport gọi `validate()` khi user POST login. Nếu return null → 401.

```typescript
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import { AuthService } from '../auth.service';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    super({ usernameField: 'email' }); // mặc định là 'username', đổi thành 'email'
  }

  async validate(email: string, password: string) {
    const user = await this.authService.validateUser(email, password);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return user; // → req.user
  }
}
```

## Step 9: Create JWT Strategy

**File:** `src/auth/strategies/jwt.strategy.ts`

Passport tự extract + verify JWT. Nếu valid → gọi `validate()` với payload.

```typescript
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET'),
    });
  }

  validate(payload: any) {
    return { userId: payload.sub, email: payload.email };
    // → req.user = { userId, email }
  }
}
```

## Step 10: Create Guards

**File:** `src/auth/guards/local-auth.guard.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class LocalAuthGuard extends AuthGuard('local') {}
```

**File:** `src/auth/guards/jwt-auth.guard.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
```

## Step 11: Create Auth Controller

**File:** `src/auth/auth.controller.ts`

```typescript
import {
  Body,
  Controller,
  Get,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @UseGuards(LocalAuthGuard)
  @Post('login')
  login(@Request() req) {
    return this.authService.login(req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  getProfile(@Request() req) {
    return req.user;
  }
}
```

## Step 12: Create Auth Module

**File:** `src/auth/auth.module.ts`

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { UsersModule } from '../users/users.module';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { LocalStrategy } from './strategies/local.strategy';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: config.get<string>('JWT_EXPIRATION', '1d') },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, LocalStrategy, JwtStrategy],
})
export class AuthModule {}
```

## Step 13: Register AuthModule in AppModule

**File:** `src/app.module.ts`

```typescript
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    // ... existing imports
    AuthModule,        // ← thêm
    UsersModule,
  ],
})
```

## Verification

```bash
# 1. Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"123456","firstName":"Thinh","lastName":"Bui"}'
# → { "access_token": "eyJ..." }

# 2. Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"123456"}'
# → { "access_token": "eyJ..." }

# 3. Profile (with token)
curl http://localhost:3000/api/auth/profile \
  -H "Authorization: Bearer <paste-token-here>"
# → { "userId": 1, "email": "test@test.com" }

# 4. Profile (no token → 401)
curl http://localhost:3000/api/auth/profile
# → { "statusCode": 401, "message": "Unauthorized" }

# 5. Register duplicate email → 409
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"123456","firstName":"Thinh","lastName":"Bui"}'
# → { "statusCode": 409, "message": "Email already exists" }
```
