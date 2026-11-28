import {
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { IngestService } from './ingest.service';

@Controller('ingest')
export class IngestController {
  constructor(private readonly ingestService: IngestService) {}

  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @Post(':code')
  @HttpCode(HttpStatus.CREATED)
  receive(@Param('code') code: string, @Req() req: Request) {
    return this.ingestService.receive(code, req);
  }
}
