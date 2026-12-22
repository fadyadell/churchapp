import { Test, TestingModule } from '@nestjs/testing';
import { mkdtempSync } from 'fs';
import { tmpdir } from 'os';
import * as path from 'path';
import { FilesController } from './files.controller';
import { FilesService } from './files.service';

describe('FilesController', () => {
  let controller: FilesController;
  let service: FilesService;

  beforeEach(async () => {
    process.env.UPLOAD_DIR = mkdtempSync(path.join(tmpdir(), 'jp-uploads-'));
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FilesController],
      providers: [FilesService],
    }).compile();
    controller = module.get(FilesController);
    service = module.get(FilesService);
  });

  it('stores an allowed file and serves it back', async () => {
    const saved = await controller.uploadFile({
      buffer: Buffer.from('%PDF-1.4 test'),
      mimetype: 'application/pdf',
      originalname: 'lesson.pdf',
      size: 13,
    } as Express.Multer.File);
    expect(saved.url).toMatch(/^\/api\/files\/[0-9a-f-]{36}\.pdf$/);
    const opened = await service.open(saved.id);
    expect(opened.mimeType).toBe('application/pdf');
    opened.stream.destroy();
  });

  it('refuses other file types and path tricks', async () => {
    await expect(
      service.save({ buffer: Buffer.from('x'), mimetype: 'text/html', originalname: 'a.html', size: 1 } as Express.Multer.File),
    ).rejects.toThrow();
    await expect(service.open('../../etc/passwd')).rejects.toThrow();
  });
});
