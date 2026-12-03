import { BadRequestException, Body, Controller, Get, Inject, Patch, Post, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { NATS_SERVICE } from 'src/config';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { AuthGuard } from 'src/guards/auth_guards';
import { FileInterceptor } from '@nestjs/platform-express';
 
import { catchError, firstValueFrom, lastValueFrom, throwError } from 'rxjs';
import { User } from 'src/decorator';
import type { CurrentUser } from 'src/interfaces/current-user.interfaces';
import { diskStorage } from "multer";
import { extname } from "path";
import { updateImageDto } from './dto/image.dto';
import { UploadHistoryDto } from './dto/upload-history.dto';
import type { Request } from 'express';
const imageFileFilter = (req: Request, file: any, callback: (error: Error | null, acceptFile: boolean) => void) => {
  if (!file.mimetype.startsWith('image/')) {
    return callback(new Error('Solo se permiten imágenes'), false);
  }
  callback(null, true);
};



@Controller('files')
export class FilesController {

 constructor(@Inject(NATS_SERVICE) private natsClient: ClientProxy) {}
@Get('example')
async example() {
  return { message: "This is an example endpoint" };
}

@Patch('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      fileFilter: imageFileFilter,
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, cb) => {
          const fileExtName = extname(file.originalname);
          const fileName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${fileExtName}`;
          cb(null, fileName);
        },
      }),
    }),
  )
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: Request,
  ) {
    try {
      if (!file) {
        throw new BadRequestException('Archivo no proporcionado');
      }

      const baseUrl = `${req.protocol}://${req.get('host')}`;
      
      return {
        status: 200,
        data: {
          filename: file.filename,
          url: `${baseUrl}/uploads/${file.filename}`,
          path: `/uploads/${file.filename}`
        }
      };
    } catch (error) {
      throw new BadRequestException(error.message || 'Error al subir la imagen');
    }
  }

  @Post('upload-history')
  @UseGuards(AuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      fileFilter: imageFileFilter,
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, cb) => {
          const fileExtName = extname(file.originalname);
          const fileName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${fileExtName}`;
          cb(null, fileName);
        },
      }),
    }),
  )
  async uploadAndCreateHistory(
    @UploadedFile() file: Express.Multer.File,
    @Body() uploadHistoryDto: UploadHistoryDto,
    @Req() req: Request,
  
  ) {
    try {
      if (!file) {
        throw new BadRequestException('Archivo no proporcionado');
      }
      
      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const photoUrl = `${baseUrl}/uploads/${file.filename}`;
      
      // Validar que el timestamp sea una fecha válida
      const timestampDate = new Date(uploadHistoryDto.timestamp);
      if (isNaN(timestampDate.getTime())) {
        throw new BadRequestException('timestamp debe ser una fecha válida');
      }

      // Crear el historial con la URL de la foto
      const historyResponse = await firstValueFrom(
        this.natsClient.send('backend.history.create', {
          reportId: uploadHistoryDto.reportId,
          photo: photoUrl,
          timestamp: timestampDate.toISOString(),
          latitude: uploadHistoryDto.latitude,
          longitude: uploadHistoryDto.longitude,
        }).pipe(
          catchError(err => {
            console.error("🔥 ERROR NATS:", err);
            return throwError(() => new RpcException(err));
          })
        )
      );

      console.log("✅ Respuesta del backend:", historyResponse);
      return historyResponse;
    } catch (error) {
      console.error("❌ Error completo:", error);
      throw new BadRequestException(error.message || 'Error al subir la imagen y crear historial');
    }
  }
}
