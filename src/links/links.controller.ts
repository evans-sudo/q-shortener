import { Controller, Get, Post, Body, Param, Delete, Res, Req, UseGuards, HttpStatus } from '@nestjs/common';
import { LinksService } from './links.service';
import { CreateLinkDto } from './dto/create-link.dto';
import type { Response, Request } from 'express';
import { ThrottlerGuard } from '@nestjs/throttler';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('links')
@Controller()
export class LinksController {
  constructor(private readonly linksService: LinksService) {}

  @UseGuards(ThrottlerGuard)
  @Post('api/links')
  @ApiOperation({ summary: 'Create a new shortened link' })
  @ApiResponse({ status: 201, description: 'The created link' })
  @ApiResponse({ status: 400, description: 'Invalid request' })
  create(@Body() createLinkDto: CreateLinkDto, @Req() req: Request) {
    console.log('IP:', req.ip);
    return this.linksService.create(createLinkDto);
  }

  @Get('api/links')
  @ApiOperation({ summary: 'List all generated short links' })
  @ApiResponse({ status: 200, description: 'List of links' })
  @ApiResponse({ status: 404, description: 'Link not found' })
  findAll() {
    return this.linksService.findAll();
  }

  @Delete('api/links/:slug')
  @ApiOperation({ summary: 'Delete a short link by its slug' })
  @ApiResponse({ status: 200, description: 'Link deleted successfully' })
  @ApiResponse({ status: 404, description: 'Link not found' })
  remove(@Param('slug') slug: string) {
    return this.linksService.remove(slug);
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Redirect to the target URL' })
  @ApiResponse({ status: 200, description: 'Redirect to the target URL' })
  @ApiResponse({ status: 404, description: 'Link not found' })
  @ApiResponse({ status: 410, description: 'Link has expired' })
  async redirect(@Param('slug') slug: string, @Req() req: Request) {
    const userAgent = req.get('user-agent');
    const targetUrl = await this.linksService.resolveAndTrackClick(slug, userAgent);
    return { url: targetUrl };
  }
}
