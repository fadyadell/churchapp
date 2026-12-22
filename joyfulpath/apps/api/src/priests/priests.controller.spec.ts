import { Test, TestingModule } from '@nestjs/testing';
import { PriestsController } from './priests.controller';
import { PrismaService } from '../prisma/prisma.service';

describe('PriestsController', () => {
  let controller: PriestsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PriestsController],
      providers: [{ provide: PrismaService, useValue: {} }],
    }).compile();

    controller = module.get<PriestsController>(PriestsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
