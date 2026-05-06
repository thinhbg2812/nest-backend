import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { hashPassword } from 'src/helpers/utils';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import { FindUsersDto } from './dto/find-user.dto';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const hashedPassword = await hashPassword(createUserDto.password);
    const user = this.usersRepository.create({
      ...createUserDto,
      password: hashedPassword,
    });

    try {
      return await this.usersRepository.save(user);
    } catch (error) {
      // Postgres unique violation code
      const pgError = error as { code?: string };
      if (pgError?.code === '23505') {
        throw new ConflictException('Email đã tồn tại trong hệ thống');
      }
      throw error; // Ném ngược các lỗi không lường trước được ra hệ thống
    }
  }

  async findAll(query: FindUsersDto) {
    const { page = 1, limit = 10, sort = 'id', email, order } = query;

    const queryBuilder = this.usersRepository.createQueryBuilder('user');

    if (email) {
      queryBuilder.where('user.email = :email', { email: `${email}` });
    }
    queryBuilder
      .orderBy(`user.${sort}`, order)
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };

    // return `This action returns all users`;
  }

  findOne(id: number) {
    return `This action returns a #${id} user`;
  }

  // update(id: number, updateUserDto: UpdateUserDto) {
  //   return `This action updates a #${id} user`;
  // }

  remove(id: number) {
    return `This action removes a #${id} user`;
  }
}
