import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { promises as fs, createReadStream } from 'fs';
import * as path from 'path';

/** What uploads may contain, by MIME type, with the extension we store them under. */
export const ALLOWED_UPLOADS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'video/mp4': 'mp4',
};
export const MAX_UPLOAD_BYTES =
  Number(process.env.MAX_UPLOAD_MB || 10) * 1024 * 1024;

const ID_PATTERN = /^[0-9a-f-]{36}\.[a-z0-9]{2,4}$/;

/**
 * Stores uploads on the API server's disk (UPLOAD_DIR, default ./uploads) and serves them
 * back through GET /api/files/:id to signed-in users. Keep UPLOAD_DIR on a persistent
 * volume; with more than one API server, use shared storage instead.
 */
@Injectable()
export class FilesService {
  private readonly dir = path.resolve(process.env.UPLOAD_DIR || 'uploads');

  async save(file: Express.Multer.File) {
    if (!file) throw new BadRequestException('No file uploaded');
    const ext = ALLOWED_UPLOADS[file.mimetype];
    if (!ext) throw new BadRequestException('This file type is not allowed');
    await fs.mkdir(this.dir, { recursive: true });
    const id = `${randomUUID()}.${ext}`;
    await fs.writeFile(path.join(this.dir, id), file.buffer, { flag: 'wx' });
    return {
      id,
      url: `/api/files/${id}`,
      filename: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
    };
  }

  async open(id: string) {
    if (!ID_PATTERN.test(id)) throw new NotFoundException('File not found');
    const full = path.join(this.dir, id);
    try {
      await fs.access(full);
    } catch {
      throw new NotFoundException('File not found');
    }
    const ext = id.split('.').pop()!;
    const mimeType =
      Object.entries(ALLOWED_UPLOADS).find(([, e]) => e === ext)?.[0] ||
      'application/octet-stream';
    return { stream: createReadStream(full), mimeType };
  }
}
