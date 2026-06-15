import { Injectable, NotFoundException, GoneException, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLinkDto } from './dto/create-link.dto';
import { generateSlug } from 'src/common/utils/slug.utils';
import { Prisma } from '@prisma/client';

@Injectable()
export class LinksService {
  private readonly logger = new Logger(LinksService.name);

  constructor(private readonly prisma: PrismaService) {}

async create(createLinkDto: CreateLinkDto) {
    let attempts = 0;

    while (attempts < 5) {
      // 1. Call your clean utility function
      const slug = generateSlug(); 

      try {
        // 2. Optimistically try to insert it
        return await this.prisma.link.create({
          data: {
            slug,
            targetUrl: createLinkDto.targetUrl,
            expiresAt: createLinkDto.expiresAt ? new Date(createLinkDto.expiresAt) : null,
          },
          select: {
            id: true,
            slug: true,
            targetUrl: true,
            expiresAt: true,
            createdAt: true,
            clickCount: true,
          },
        });
      } catch (error) {
        // 3. Handle collision if the DB unique constraint fails
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          attempts++;
          continue;
        }
        throw error;
      }
    }

    throw new BadRequestException('Failed to generate a unique slug');
  }

  async findAll() {
    return this.prisma.link.findMany({
      select: {
        id: true,
        slug: true,
        targetUrl: true,
        expiresAt: true,
        createdAt: true,
        clickCount: true,
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  async remove(slug: string) {
    const link = await this.prisma.link.findUnique({ where: { slug } });
    if (!link) {
      throw new NotFoundException('Link not found');
    }
    await this.prisma.link.delete({ where: { slug } });
    return { success: true };
  }

  async resolveAndTrackClick(slug: string, userAgent?: string) {
    const link = await this.prisma.link.findUnique({ where: { slug } });

    if (!link) {
      throw new NotFoundException('Link not found');
    }

    if (link.expiresAt && new Date() > link.expiresAt) {
      throw new GoneException('Link has expired');
    }

    // Increment click count and log analytics
    try {
      await this.prisma.$transaction([
        this.prisma.link.update({
          where: { id: link.id },
          data: { clickCount: { increment: 1 } },
        }),
        this.prisma.click.create({
          data: {
            linkId: link.id,
            userAgent: userAgent || null,
          },
        }),
      ]);
    } catch (error) {
      this.logger.error(`Failed to track click for slug ${slug}: ${(error as Error).message}`);
      // Non-blocking: continue redirecting even if analytics fails
    }

    return link.targetUrl;
  }
}
