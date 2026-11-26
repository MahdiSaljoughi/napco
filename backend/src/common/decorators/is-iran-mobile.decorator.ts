import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { Matches } from 'class-validator';
import { normalizeIranMobile } from '../utils/mobile.util';

export const IsIranMobile = () =>
  applyDecorators(
    Transform(({ value }) => normalizeIranMobile(value)),
    Matches(/^09\d{9}$/, { message: 'شماره موبایل معتبر نیست' }),
  );
