import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import {
  ALLOWED_UPLOADS,
  FilesService,
  MAX_UPLOAD_BYTES,
} from './files.service';

export const uploadInterceptor = () =>
  FileInterceptor('file', {
    limits: { fileSize: MAX_UPLOAD_BYTES },
    fileFilter: (_req, file, cb) =>
      ALLOWED_UPLOADS[file.mimetype]
        ? cb(null, true)
        : cb(new BadRequestException('This file type is not allowed'), false),
  });

@Controller('files')
@UseGuards(JwtAuthGuard, RolesGuard)
export class FilesController {
  constructor(private readonly files: FilesService) {}

  @Post('upload')
  @UseInterceptors(uploadInterceptor())
  uploadFile(@UploadedFile() file: Express.Multer.File) {
    return this.files.save(file);
  }

  @Get(':id')
  async download(@Param('id') id: string, @Res() res: Response) {
    const { stream, mimeType } = await this.files.open(id);
    res.setHeader('Content-Type', mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    stream.pipe(res);
  }
}
