import {
  Controller, Get, Post, Body, Patch, Param, Delete,
  Query, DefaultValuePipe, ParseIntPipe
} from '@nestjs/common';
import { BookingService, } from './booking.service.js';
import { generateParseIntPipe } from '../utils/index.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { UpdateBookingDto } from './dto/update-booking.dto.js';
import { InjectEntityManager } from '@nestjs/typeorm';
import { EntityManager } from 'typeorm/entity-manager/EntityManager.js';
import { Booking } from './entities/booking.entity.js';
import { User } from '../users/entities/user.entity.js';
import { MeetingRoom } from '../meeting-room/entities/meeting-room.entity.js';
import { RequireLogin, UserInfo } from '../custom.decorator.js';

@Controller('booking')
export class BookingController {
  constructor(
    private readonly bookingService: BookingService
  ) { }

  // 初始化数据
  @InjectEntityManager()
  private entityManager: EntityManager;
  async initData() {
    const user1 = await this.entityManager.findOneBy(User, {
      id: 1
    });
    const user2 = await this.entityManager.findOneBy(User, {
      id: 2
    });

    const room1 = await this.entityManager.findOneBy(MeetingRoom, {
      id: 3
    });
    const room2 = await await this.entityManager.findOneBy(MeetingRoom, {
      id: 6
    });

    const booking1 = new Booking();
    booking1.room = room1 as MeetingRoom;
    booking1.user = user1 as User;
    booking1.startTime = new Date();
    booking1.endTime = new Date(Date.now() + 1000 * 60 * 60);

    await this.entityManager.save(Booking, booking1);

    const booking2 = new Booking();
    booking2.room = room2 as MeetingRoom;
    booking2.user = user2 as User;
    booking2.startTime = new Date();
    booking2.endTime = new Date(Date.now() + 1000 * 60 * 60);

    await this.entityManager.save(Booking, booking2);

    const booking3 = new Booking();
    booking3.room = room1 as MeetingRoom;
    booking3.user = user2 as User;
    booking3.startTime = new Date();
    booking3.endTime = new Date(Date.now() + 1000 * 60 * 60);

    await this.entityManager.save(Booking, booking3);

    const booking4 = new Booking();
    booking4.room = room2 as MeetingRoom;
    booking4.user = user1 as User;
    booking4.startTime = new Date();
    booking4.endTime = new Date(Date.now() + 1000 * 60 * 60);

    await this.entityManager.save(Booking, booking4);
  }

  // 预订列表
  @Get('list')
  @RequireLogin()
  async list(
    @Query('pageNo', new DefaultValuePipe(1), generateParseIntPipe('pageNo')) pageNo: number,
    @Query('pageSize', new DefaultValuePipe(10), generateParseIntPipe('pageSize')) pageSize: number,
    @Query('username') username: string,
    @Query('meetingRoomName') meetingRoomName: string,
    @Query('meetingRoomPosition') meetingRoomPosition: string,
    @Query('bookingTimeRangeStart', new ParseIntPipe({ optional: true })) bookingTimeRangeStart?: number,
    @Query('bookingTimeRangeEnd', new ParseIntPipe({ optional: true })) bookingTimeRangeEnd?: number,
  ) {
    return this.bookingService.find(pageNo, pageSize, username, meetingRoomName, meetingRoomPosition, bookingTimeRangeStart, bookingTimeRangeEnd);
  }

  // 申请预订
  @Post('add')
  @RequireLogin()
  async add(@Body() booking: CreateBookingDto, @UserInfo('userId') userId: number) {
    await this.bookingService.add(booking, userId);
    return 'success'
  }

  // 通过审批
  @Get("apply/:id")
  async apply(@Param('id') id: number) {
    return this.bookingService.apply(id);
  }

  // 驳回审批
  @Get("reject/:id")
  async reject(@Param('id') id: number) {
    return this.bookingService.reject(id);
  }

  // 解除绑定
  @Get("unbind/:id")
  async unbind(@Param('id') id: number) {
    return this.bookingService.unbind(id);
  }

  // 催办
  @Get('urge/:id')
  async urge(@Param('id') id: number) {
    return this.bookingService.urge(id);
  }

}
