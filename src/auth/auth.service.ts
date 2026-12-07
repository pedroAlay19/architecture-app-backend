import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt'
import { CreateUserDto, LoginUserDto } from './dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { JwtService } from '@nestjs/jwt';
import { MESSAGES } from '../common/constants/messages.constants';
import { ValidRoles } from './interfaces/valid-roles';

@Injectable()
export class AuthService {

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,

    private readonly jwtService: JwtService
  ){}

  async create(createUserDto: CreateUserDto) {
    try {
      const {password, role = ValidRoles.architect, ...userData} = createUserDto

      const user = this.userRepository.create({
        ...userData,
        roles: [role],
        password: bcrypt.hashSync(password, 10)
      });
      await this.userRepository.save(user);

      return {
        ...user,
        token: this.getJwtToken({id: user.id})
      };

    } catch (error) {
      this.handleDBError(error)
    }
  }

  async login(loginUserDto: LoginUserDto) {

      const {email, password} = loginUserDto;

      const user = await this.userRepository.findOne({
        where: { email },
        select: { id: true, email: true, password: true, fullName: true, roles: true },
      });

      if (!user || !bcrypt.compareSync(password, user.password))
        throw new UnauthorizedException(MESSAGES.RULES.INVALID_CREDENTIALS);

      const { password: _, ...safeUser } = user;

      return {
        user: safeUser,
        token: this.getJwtToken({id: user.id})
      };
  }

  private getJwtToken(payload: JwtPayload) {
    const token = this.jwtService.sign(payload);
    return token;
  }

  private handleDBError(error: unknown): never {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505')
      throw new BadRequestException(MESSAGES.COMMON.ALREADY_EXISTS);

    throw new BadRequestException(MESSAGES.COMMON.INVALID_REQUEST);
  }
}
