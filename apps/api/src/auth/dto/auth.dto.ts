import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { SAUDI_MOBILE_PATTERN } from '../../common/phone';

const PHONE_MESSAGE = 'phone must be a Saudi mobile number (05XXXXXXXX)';

export class RequestOtpDto {
  @Matches(SAUDI_MOBILE_PATTERN, { message: PHONE_MESSAGE })
  phone!: string;
}

export class VerifyOtpDto {
  @Matches(SAUDI_MOBILE_PATTERN, { message: PHONE_MESSAGE })
  phone!: string;

  @Matches(/^\d{6}$/, { message: 'code must be 6 digits' })
  code!: string;
}

export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  refreshToken!: string;
}
