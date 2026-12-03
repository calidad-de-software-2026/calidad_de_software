import { IsString } from "class-validator"

export class updateImageDto {
    @IsString()
    userId: string
    @IsString()
    urlImage: string
}