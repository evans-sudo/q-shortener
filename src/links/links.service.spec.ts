import { Test, TestingModule } from '@nestjs/testing';
import { LinksService } from './links.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException, GoneException } from '@nestjs/common';

describe('LinksService', () => {
  let service: LinksService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LinksService,
        {
          provide: PrismaService,
          useValue: {
            link: {
              create: jest.fn(),
              findUnique: jest.fn(),
              findMany: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
            },
            click: {
              create: jest.fn(),
            },
            $transaction: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<LinksService>(LinksService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a short link', async () => {
      const createLinkDto = { targetUrl: 'https://example.com' };
      const expectedResult = { id: '1', slug: 'random', targetUrl: createLinkDto.targetUrl };
      
      jest.spyOn(prisma.link, 'findUnique').mockResolvedValue(null);
      jest.spyOn(prisma.link, 'create').mockResolvedValue(expectedResult as any);

      const result = await service.create(createLinkDto);
      expect(result).toEqual(expectedResult);
      expect(prisma.link.create).toHaveBeenCalled();
    });
  });

  describe('resolveAndTrackClick', () => {
    it('should throw NotFoundException if link does not exist', async () => {
      jest.spyOn(prisma.link, 'findUnique').mockResolvedValue(null);
      
      await expect(service.resolveAndTrackClick('missing')).rejects.toThrow(NotFoundException);
    });

    it('should throw GoneException if link has expired', async () => {
      const expiredLink = { 
        id: '1', 
        slug: 'expired', 
        targetUrl: 'https://example.com', 
        expiresAt: new Date(Date.now() - 1000) 
      };
      jest.spyOn(prisma.link, 'findUnique').mockResolvedValue(expiredLink as any);
      
      await expect(service.resolveAndTrackClick('expired')).rejects.toThrow(GoneException);
    });

    it('should return targetUrl and track click', async () => {
      const validLink = { 
        id: '1', 
        slug: 'valid', 
        targetUrl: 'https://example.com', 
        expiresAt: null 
      };
      jest.spyOn(prisma.link, 'findUnique').mockResolvedValue(validLink as any);
      jest.spyOn(prisma, '$transaction').mockResolvedValue([validLink, {}] as any);

      const result = await service.resolveAndTrackClick('valid', 'Test Agent');
      expect(result).toBe('https://example.com');
      expect(prisma.$transaction).toHaveBeenCalled();
    });
  });
});
