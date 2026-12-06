import {
  Controller, Get, Post, Body, Patch, Put,
  Param, Delete, Query, DefaultValuePipe,
  BadRequestException,
} from '@nestjs/common';
import { MeetingRoomService } from './meeting-room.service.js';
import { generateParseIntPipe } from '../utils/index.js';
import { MeetingRoom } from "./entities/meeting-room.entity.js";
import { CreateMeetingRoomDto } from "./dto/create-meeting-room.dto.js";
import { UpdateMeetingRoomDto } from "./dto/update-meeting-room.dto.js";
import { Repository, } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { RequireLogin } from '../custom.decorator.js';

@Controller('meeting-room')
@RequireLogin()
export class MeetingRoomController {
  constructor(
    private readonly meetingRoomService: MeetingRoomService,
    @InjectRepository(MeetingRoom)
    private readonly repository: Repository<MeetingRoom>,
  ) { }

  @Get('list')
  async list(
    @Query('pageNo', new DefaultValuePipe(1), generateParseIntPipe('pageNo')) pageNo: number,
    @Query('pageSize', new DefaultValuePipe(2), generateParseIntPipe('pageSize')) pageSize: number,
    @Query('name') name?: string,
    @Query('capacity', new DefaultValuePipe(0), generateParseIntPipe('capacity')) capacity?: number,
    @Query('equipment') equipment?: string,
    @Query('location') location?: string,
  ) {
    console.log('pageNo', pageNo, 'pageSize', pageSize, 'name', 
      name, 'capacity', capacity, 'equipment', equipment, 'location', location
    );

    return await this.meetingRoomService.find(pageNo, pageSize, name, capacity, equipment, location);
  }

  @Post('create')
  async create(@Body() meetingRoomDto: CreateMeetingRoomDto) {
    const room = await this.repository.findOneBy({
      name: meetingRoomDto.name
    });

    if (room) {
      throw new BadRequestException('会议室名字已存在');
    }

    return await this.repository.save(meetingRoomDto);
  }

  @Put('update')
  async update(@Body() meetingRoomDto: UpdateMeetingRoomDto) {
    return await this.meetingRoomService.update(meetingRoomDto);
  }

  @Get(':id')
  async find(@Param('id') id: number) {
    return await this.meetingRoomService.findById(id);
  }

  @Delete(':id')
  async delete(@Param('id') id: number) {
    return await this.meetingRoomService.delete(id);
  }

}
