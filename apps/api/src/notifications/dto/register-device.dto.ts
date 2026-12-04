import { IsIn, IsString, Length } from 'class-validator';

export const PLATFORMS = ['IOS', 'ANDROID'] as const;

/** Body of POST /me/devices (US-20). */
export class RegisterDeviceDto {
  @IsString()
  @Length(1, 512) // device_tokens.token VARCHAR(512)
  token!: string;

  @IsIn(PLATFORMS)
  platform!: (typeof PLATFORMS)[number];
}
