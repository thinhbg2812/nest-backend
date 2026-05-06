import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { faker } from '@faker-js/faker';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import { hashPassword } from '../helpers/utils';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const usersRepo = app.get<Repository<User>>(getRepositoryToken(User));

  const TOTAL = 100;
  const PASSWORD = await hashPassword('Password@123');

  const users: Partial<User>[] = [];

  for (let i = 0; i < TOTAL; i++) {
    users.push({
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
      email: faker.internet.email().toLowerCase(),
      password: PASSWORD,
      isActive: faker.datatype.boolean({ probability: 0.85 }),
      phone: faker.phone.number({ style: 'national' }),
    });
  }

  // Batch insert, skip duplicates on email
  await usersRepo
    .createQueryBuilder()
    .insert()
    .into(User)
    .values(users)
    .orIgnore() // skip if email unique constraint violated
    .execute();

  const count = await usersRepo.count();
  console.log(`✅ Seeded. Total users in DB: ${count}`);

  await app.close();
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
