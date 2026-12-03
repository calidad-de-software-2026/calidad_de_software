import { BadRequestException, Body, Controller, Post, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import type { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import type { AuthUser } from '../../common/types/auth-user';
import { ImageUpload, publicUrl } from '../../common/upload/image-upload';
import { UploadHistoryDto } from './dto/history.dto';
import { HistoryService } from './history.service';

@Controller('files')
@UseGuards(JwtAuthGuard)
export class FilesController {
  constructor(private readonly history: HistoryService) {}

  /** Multipart: file (imagen) + reportId, latitude, longitude, timestamp? */
  @Post('upload-history')
  @UseInterceptors(ImageUpload())
  uploadHistory(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: UploadHistoryDto,
    @Req() req: Request,
    @CurrentUser() user: AuthUser,
  ) {
    if (!file) throw new BadRequestException('Falta la imagen en el campo "file"');
    return this.history.create({ ...dto, photo: publicUrl(req, file.filename) }, user);
  }
}
