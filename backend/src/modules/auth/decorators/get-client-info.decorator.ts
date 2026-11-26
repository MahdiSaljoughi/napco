import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { parseDeviceName } from '../../../common/utils/client-info.util';
import { ClientInfo } from '../auth.types';

export const GetClientInfo = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): ClientInfo => {
    const req = ctx.switchToHttp().getRequest<Request>();
    const userAgent = String(req.headers['user-agent'] ?? '').slice(0, 300);
    const custom = String(req.headers['x-device-name'] ?? '')
      .replace(/[\u0000-\u001f]/g, '')
      .trim()
      .slice(0, 60);

    return {
      ip: req.ip ?? 'unknown',
      userAgent,
      deviceName: custom || parseDeviceName(userAgent),
    };
  },
);
