import { Controller, Post, Body } from '@nestjs/common';
import { CreateUserDto, LoginUserDto } from './dto';
import { ResponseMessage } from '../common/decorators/response-message.decorator';
import { MESSAGES } from '../common/constants/messages.constants';
import { LoginUserUseCase } from './use-cases/login-user.use-case';
import { RegisterUserUseCase } from './use-cases/register-user.use-case';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerUserUseCase: RegisterUserUseCase,
    private readonly loginUserUseCase: LoginUserUseCase,
  ) {}

  @Post('register')
  @ResponseMessage(MESSAGES.COMMON.CREATED)
  createUser(@Body() createAuthDto: CreateUserDto) {
    return this.registerUserUseCase.execute(createAuthDto);
  }

  @Post('login')
  @ResponseMessage(MESSAGES.COMMON.SUCCESS)
  loginUser(@Body() loginUserDto: LoginUserDto) {
    return this.loginUserUseCase.execute(loginUserDto);
  }
}
