import { CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';
import type { CurrentUser } from 'src/interfaces/current-user.interfaces';
import { UserRole } from 'src/interfaces/current-user.interfaces';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user: CurrentUser = request.user;

    if (!user) {
      throw new ForbiddenException('No user found in request');
    }

    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Access denied. Admin role required');
    }

    return true;
  }
}
