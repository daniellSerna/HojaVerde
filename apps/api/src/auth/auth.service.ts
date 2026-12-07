import {
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  authSessionSchema,
  staffSchema,
  type LoginInput,
} from '@hojaverde/contracts';
import { AUTH_REPOSITORY, type AuthRepository, type AuthStaff } from './auth.repository.js';
import { verifyPassword } from './password.js';
import { issueToken } from './token.js';

@Injectable()
export class AuthService {
  constructor(@Inject(AUTH_REPOSITORY) private readonly repository: AuthRepository) {}

  async login(input: LoginInput) {
    const staff = await this.repository.findByUsername(input.username);
    if (!staff || !staff.active || !(await verifyPassword(input.password, staff.passwordHash))) {
      throw new UnauthorizedException('Invalid username or password');
    }
    const token = issueToken(staff.id, staff.role);
    return authSessionSchema.parse({
      ...token,
      tokenType: 'Bearer',
      user: this.profile(staff),
    });
  }

  async currentUser(id: string, role: AuthStaff['role']) {
    const staff = await this.repository.findById(id);
    if (!staff || !staff.active || staff.role !== role) {
      throw new UnauthorizedException('Staff account is inactive or no longer valid');
    }
    return staffSchema.omit({ username: true, active: true }).parse(this.profile(staff));
  }

  private profile(staff: AuthStaff) {
    return { id: staff.id, displayName: staff.displayName, role: staff.role };
  }
}
