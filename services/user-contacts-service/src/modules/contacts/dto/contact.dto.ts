import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength, IsIn } from 'class-validator';

export class CreateContactDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  contactName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  relationship: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{7,15}$/, { message: 'Phone number must be 7-15 digits' })
  phoneNumber: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^\+\d{1,4}$/, { message: 'Country code must start with + followed by 1-4 digits' })
  countryCode: string;

  @IsOptional()
  @IsString()
  @IsIn(['full', 'location_only'])
  accessLevel?: string;
}

export class UpdateContactDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  contactName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  relationship?: string;

  @IsOptional()
  @IsString()
  @IsIn(['full', 'location_only'])
  accessLevel?: string;
}
