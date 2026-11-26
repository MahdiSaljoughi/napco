import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { UsersService } from '../../users/users.service';
import { AuthenticatedRequest } from '../auth.types';
import { TokenService } from '../services/token.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly tokenService: TokenService,
    private readonly usersService: UsersService,
  ) {
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const [scheme, token] = request.headers.authorization?.split(' ') ?? [];

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('توکن ارسال نشده است');
    }

    const payload = await this.tokenService.verifyAccessToken(token);
    const user = await this.usersService.findByUid(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('کاربر نامعتبر است');
    }

    request.user = user;
    request.sessionId = payload.sid;
    return true;
  }
}
