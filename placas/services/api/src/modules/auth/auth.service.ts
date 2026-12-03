import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { AuthUser, UserRole } from '../../common/types/auth-user';
import { CredentialsDto } from './dto/auth.dto';
import { User } from './user.entity';

export interface AuthResult {
  user: AuthUser;
  token: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly jwt: JwtService,
  ) {}

  register(dto: CredentialsDto): Promise<AuthResult> {
    return this.createUser(dto, UserRole.USER);
  }

  /**
   * Crea un admin. Solo se permite si lo pide otro admin,
   * o si todavía no existe ningún admin (primer arranque).
   */
  async registerAdmin(dto: CredentialsDto, requester?: AuthUser): Promise<AuthResult> {
    const adminExists = await this.users.exists({ where: { role: UserRole.ADMIN } });
    if (adminExists && requester?.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Solo un administrador puede crear otros administradores');
    }
    return this.createUser(dto, UserRole.ADMIN);
  }

  async login({ email, password }: CredentialsDto): Promise<AuthResult> {
    const user = await this.users.findOne({
      where: { email },
      select: { id: true, email: true, role: true, isActive: true, password: true },
    });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException('Email o contraseña incorrectos');
    }
    if (!user.isActive) {
      throw new UnauthorizedException('Usuario desactivado');
    }
    return this.buildResult(user);
  }

  async me(id: string): Promise<User> {
    const user = await this.users.findOne({ where: { id } });
    if (!user || !user.isActive) throw new UnauthorizedException('Usuario no válido');
    return user;
  }

  private async createUser({ email, password }: CredentialsDto, role: UserRole): Promise<AuthResult> {
    if (await this.users.exists({ where: { email } })) {
      throw new ConflictException('Ya existe un usuario con ese email');
    }
    const user = await this.users.save(
      this.users.create({ email, password: await bcrypt.hash(password, 10), role }),
    );
    return this.buildResult(user);
  }

  private buildResult(user: Pick<User, 'id' | 'email' | 'role'>): AuthResult {
    const authUser: AuthUser = { id: user.id, email: user.email, role: user.role };
    const token = this.jwt.sign({ sub: user.id, email: user.email, role: user.role });
    return { user: authUser, token };
  }
}
