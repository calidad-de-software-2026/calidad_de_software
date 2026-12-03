import { Controller, Post, Body, Inject, UseGuards, Get, Headers } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from 'src/config';
import { User } from 'src/decorator';
import { AuthGuard } from 'src/guards/auth_guards';
import type { CurrentUser } from 'src/interfaces/current-user.interfaces';


@Controller('auth')
export class AuthController {
  constructor(@Inject(NATS_SERVICE) private natsClient: ClientProxy) {}

  @Post('register')
  async register(@Body() registerDto: { email: string; password: string; role?: string }) {
    return await firstValueFrom(
      this.natsClient.send('auth.register', registerDto)
    );
  }

  @Post('register-admin')
  async registerAdmin(@Body() registerDto: { email: string; password: string }) {
    return await firstValueFrom(
      this.natsClient.send('auth.register-admin', registerDto)
    );
  }

  @Post('login')
  async login(@Body() loginDto: { email: string; password: string }) {
    return await firstValueFrom(
      this.natsClient.send('auth.login', loginDto)
    );
  }

  @Post('validate-token')
  async validateToken(@Body() body: { token: string }) {
    return await firstValueFrom(
      this.natsClient.send('auth.validate-token', body)
    );
  }

  @Get('me')
  async getMe(@Headers('authorization') authorization: string) {
    if (!authorization) {
      return { error: 'No token provided' };
    }

    const token = authorization.replace('Bearer ', '');
    return await firstValueFrom(
      this.natsClient.send('auth.validate-token', { token })
    );
  }
  @Get('example')
  @UseGuards(AuthGuard)
  getExample(@User() user: CurrentUser, @Body() body: any   ) {
    return user;
  }
}
