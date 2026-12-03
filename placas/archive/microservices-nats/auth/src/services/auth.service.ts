import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserEntity, UserRole } from '../entities/user.entity';
import { RegisterDto, LoginDto } from '../dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserEntity)
    private userRepository: Repository<UserEntity>,
    private jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto) {
    try {
      const { email, password, role } = registerDto;

      // Verificar si el usuario ya existe
      const existingUser = await this.userRepository.findOne({ where: { email } });
      if (existingUser) {
        throw new UnauthorizedException('User already exists');
      }

      // Hash de la contraseña
      const hashedPassword = await bcrypt.hash(password, 10);

      // Crear usuario
      const user = this.userRepository.create({
        email,
        password: hashedPassword,
        role,
      });

      await this.userRepository.save(user);

      // Generar token
      const token = this.generateToken(user);

      return {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
        token,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException(error.message || 'Error al registrar usuario');
    }
  }

  async login(loginDto: LoginDto) {
    try {
      const { email, password } = loginDto;

      // Buscar usuario
      const user = await this.userRepository.findOne({ where: { email } });
      if (!user) {
        throw new UnauthorizedException('Invalid credentials');
      }

      // Verificar contraseña
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        throw new UnauthorizedException('Invalid credentials');
      }

      // Verificar si está activo
      if (!user.isActive) {
        throw new UnauthorizedException('User is inactive');
      }

      // Generar token
      const token = this.generateToken(user);

      return {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
        token,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException(error.message || 'Error al iniciar sesión');
    }
  }

  async validateToken(token: string) {
    try {
      const payload = this.jwtService.verify(token);
      
      const user = await this.userRepository.findOne({ 
        where: { id: payload.sub } 
      });

      if (!user || !user.isActive) {
        throw new UnauthorizedException('Invalid token');
      }

      return {
        valid: true,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }
  }

  async registerAdmin(registerDto: RegisterDto) {
    try {
      const { email, password } = registerDto;

      // Verificar si el usuario ya existe
      const existingUser = await this.userRepository.findOne({ where: { email } });
      if (existingUser) {
        throw new UnauthorizedException('User already exists');
      }

      // Hash de la contraseña
      const hashedPassword = await bcrypt.hash(password, 10);

      // Crear usuario con rol admin
      const user = this.userRepository.create({
        email,
        password: hashedPassword,
        role: UserRole.ADMIN, // Forzar rol admin
      });

      await this.userRepository.save(user);

      // Generar token
      const token = this.generateToken(user);

      return {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
        token,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException(error.message || 'Error al registrar administrador');
    }
  }

  private generateToken(user: UserEntity): string {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return this.jwtService.sign(payload);
  }
}
