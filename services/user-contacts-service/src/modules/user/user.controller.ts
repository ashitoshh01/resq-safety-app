import { Controller, Get, Patch, Body, UseGuards, Req } from '@nestjs/common';
import { Request } from 'express';
import { UserService } from './user.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  /**
   * GET /v1/users/me — Get authenticated user's profile.
   */
  @Get('me')
  async getProfile(@Req() req: Request & { user: { sub: string } }) {
    const profile = await this.userService.getProfile(req.user.sub);
    return {
      id: profile.id,
      phoneNumber: profile.phoneNumber,
      name: profile.name,
      email: profile.email,
    };
  }

  /**
   * PATCH /v1/users/me — Update authenticated user's profile.
   */
  @Patch('me')
  async updateProfile(
    @Req() req: Request & { user: { sub: string } },
    @Body() dto: UpdateProfileDto,
  ) {
    const profile = await this.userService.updateProfile(req.user.sub, dto);
    return {
      id: profile.id,
      phoneNumber: profile.phoneNumber,
      name: profile.name,
      email: profile.email,
    };
  }
}
