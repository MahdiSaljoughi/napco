import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly usersRepository: Repository<User>,
  ) {}

  findByMobile(mobile: string) {
    return this.usersRepository.findOne({
      where: { mobile },
      withDeleted: true,
    });
  }

  findByUid(uid: string) {
    return this.usersRepository.findOne({ where: { uid } });
  }

  createByMobile(mobile: string) {
    return this.usersRepository.save(this.usersRepository.create({ mobile }));
  }

  async setTwoFactor(
    user: User,
    settings: { enabled: boolean; passwordHash: string | null },
  ) {
    await this.usersRepository.update(user.id, {
      twoFactorEnabled: settings.enabled,
      passwordHash: settings.passwordHash,
    });
  }

  async setPassword(user: User, passwordHash: string) {
    await this.usersRepository.update(user.id, { passwordHash });
  }
}
