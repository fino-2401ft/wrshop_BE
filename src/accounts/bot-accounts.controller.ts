import {
  Body,
  CanActivate,
  Controller,
  ExecutionContext,
  HttpCode,
  Injectable,
  Param,
  ParseIntPipe,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'crypto';
import type { Request } from 'express';
import { AccountsService } from './accounts.service';
import { BotStatusDto } from './dto';

/** Khóa riêng cho bot Discord/Telegram (header x-bot-key). Chưa cấu hình BOT_API_KEY → từ chối hết. */
@Injectable()
export class BotKeyGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext) {
    const expected = this.config.get<string>('BOT_API_KEY')?.trim() ?? '';
    const raw = context.switchToHttp().getRequest<Request>().headers['x-bot-key'];
    const given = typeof raw === 'string' ? raw.trim() : '';
    const hash = (value: string) => createHash('sha256').update(value).digest();
    if (expected.length < 32 || !given || !timingSafeEqual(hash(expected), hash(given))) {
      throw new UnauthorizedException('Bot key không hợp lệ');
    }
    return true;
  }
}

@Controller('api/integrations/bot/accounts')
@UseGuards(BotKeyGuard)
export class BotAccountsController {
  constructor(private readonly accounts: AccountsService) {}

  /** Lệnh /sold và /gop của bot. */
  @Post(':code/status')
  @HttpCode(200)
  setStatus(@Param('code', ParseIntPipe) code: number, @Body() dto: BotStatusDto) {
    return this.accounts.setStatusFromBot(code, dto);
  }
}
