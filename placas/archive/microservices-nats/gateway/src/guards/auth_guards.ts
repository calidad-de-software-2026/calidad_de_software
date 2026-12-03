import {
    CanActivate,
    ExecutionContext,
    Inject,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Request } from 'express';
import { firstValueFrom } from 'rxjs';
import { NATS_SERVICE } from 'src/config';
import type { CurrentUser } from 'src/interfaces/current-user.interfaces';

@Injectable()
export class AuthGuard implements CanActivate {

    constructor(
        @Inject(NATS_SERVICE) private readonly client: ClientProxy
    ) {

    }
    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();
        const token = this.extractTokenFromHeader(request);
        if (!token) {
            throw new UnauthorizedException();
        }
        try {
            const response = await firstValueFrom(
                this.client.send('auth.validate-token', { token })
            )
            if (!response.valid) {
                throw new UnauthorizedException();
            }
            const userdata  = response.user;
            const user: CurrentUser = {
                idUser: userdata.id,
                email: userdata.email   ,
                role: userdata.role
            }
            request['user'] = user;

        } catch {
            throw new UnauthorizedException();
        }
        return true
    }
    private extractTokenFromHeader(request: Request): string | undefined {
        const [type, token] = request.headers.authorization?.split(' ') ?? [];
        return type === 'Bearer' ? token : undefined;
    }

}