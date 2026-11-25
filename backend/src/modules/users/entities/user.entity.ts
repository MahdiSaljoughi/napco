import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { UserRole } from '../../../common/enums/user-role.enum'

@Entity('users')
export class User extends BaseEntity {
  @Column({name: 'mobile', length: 20, unique: true})
  mobile!: string;

  @Column({name: 'username', length: 50, unique: true, nullable: true})
  username?: string | null;

  @Column({name: 'first_name', length: 100, nullable: true})
  firstName?: string | null;

  @Column({name: 'last_name', length: 100, nullable: true})
  lastName?: string | null;

  @Column({name: 'email', length: 255, unique: true, nullable: true})
  email?: string | null;

  @Column({name: 'password_hash', length: 255, nullable: true})
  passwordHash?: string | null;

  @Column({name: 'two_factor_enabled', default: false})
  twoFactorEnabled!: boolean;

  @Column({name: 'is_active', default: true})
  isActive!: boolean;

  @Index('idx_users_role')
  @Column({type: 'enum', name: 'role', enum: UserRole, default: UserRole.USER})
  role!: UserRole;
}