import { Injectable, BadRequestException, Inject } from '@nestjs/common';
import { Like, Between, LessThanOrEqual, MoreThanOrEqual, LessThan, MoreThan } from 'typeorm';
import { EntityManager } from 'typeorm';
import { InjectEntityManager } from '@nestjs/typeorm';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { UpdateBookingDto } from './dto/update-booking.dto.js';
import { Booking } from './entities/booking.entity.js';
import { MeetingRoom } from '../meeting-room/entities/meeting-room.entity.js';
import { User } from '../users/entities/user.entity.js';
import { RedisService } from '../redis/redis.service.js';
import { EmailService } from '../email/email.service.js';

@Injectable()
export class BookingService {
  constructor(
    @InjectEntityManager()
    private entityManager: EntityManager,
    private redisService: RedisService,
    private emailService: EmailService
  ) { }

  async find(
    pageNo: number,
    pageSize: number,
    username: string,
    meetingRoomName: string,
    meetingRoomPosition: string,
    bookingTimeRangeStart: number,
    bookingTimeRangeEnd: number) {
    const skipCount = (pageNo - 1) * pageSize;

    const condition: Record<string, any> = {};

    // 参数校验
    if (username) {
      condition.user = {
        username: Like(`%${username}%`)
      }
    }

    if (meetingRoomName) {
      condition.room = {
        name: Like(`%${meetingRoomName}%`)
      }
    }

    if (meetingRoomPosition) {
      if (!condition.room) {
        condition.room = {}
      }
      condition.room.location = Like(`%${meetingRoomPosition}%`)
    }

    if (bookingTimeRangeStart) {
      if (!bookingTimeRangeEnd) {
        bookingTimeRangeEnd = bookingTimeRangeStart + 60 * 60 * 1000
      }
      condition.startTime = Between(new Date(bookingTimeRangeStart), new Date(bookingTimeRangeEnd))
    }

    const [bookings, totalCount] = await this.entityManager.findAndCount(Booking, {
      where: condition,
      relations: {
        user: true,
        room: true,
      },
      skip: skipCount,
      take: pageSize
    });

    return {
      bookings: bookings.map(item => {
        const { password, ...user } = item?.user || {};
        void password;
        return { ...item, user };
      }),
      totalCount
    }
  }

  async add(bookingDto: CreateBookingDto, userId: number) {
    // 校验会议室
    const meetingRoom = await this.entityManager.findOneBy(MeetingRoom, {
      id: bookingDto.meetingRoomId
    });

    if (!meetingRoom) {
      throw new BadRequestException(`未找到${bookingDto.meetingRoomId}该会议室`);
    }

    // 校验用户
    const user = await this.entityManager.findOneBy(User, {
      id: userId
    });

    if (!user) {
      throw new BadRequestException(`未找到${userId}该用户`);
    }

    // 校验时间
    const startTime = new Date(bookingDto.startTime);
    const endTime = new Date(bookingDto.endTime);

    if (startTime >= endTime) {
      throw new BadRequestException('开始时间必须早于结束时间');
    }

    const booking = new Booking();
    booking.room = meetingRoom;
    booking.user = user;
    booking.startTime = startTime;
    booking.endTime = endTime;

    // 校验时间段重叠：已有.start < 新.end && 已有.end > 新.start
    const conflict = await this.entityManager.findOneBy(Booking, {
      room: {
        id: meetingRoom.id
      },
      startTime: LessThan(booking.endTime),
      endTime: MoreThan(booking.startTime)
    });

    if (conflict) {
      throw new BadRequestException('该时间段已被预定');
    }

    await this.entityManager.save(Booking, booking);
  }

  async apply(id: number) {
    // 校验 id 是否存在
    let res = await this.entityManager.findOneBy(Booking, {
      id
    });
    if (!res) {
      throw new BadRequestException(`未找到id为${id}的预定记录`);
    }

    await this.entityManager.update(Booking, {
      id
    }, {
      status: '审批通过'
    });
    return 'success'
  }

  async reject(id: number) {
    // 校验 id 是否存在
    let res = await this.entityManager.findOneBy(Booking, {
      id
    });
    if (!res) {
      throw new BadRequestException(`未找到id为${id}的预定记录`);
    }
    await this.entityManager.update(Booking, {
      id
    }, {
      status: '审批驳回'
    });
    return 'success'
  }

  async unbind(id: number) {
    // 校验 id 是否存在
    let res = await this.entityManager.findOneBy(Booking, {
      id
    });
    if (!res) {
      throw new BadRequestException(`未找到id为${id}的预定记录`);
    }
    await this.entityManager.update(Booking, {
      id
    }, {
      status: '已解除'
    });
    return 'success'
  }

  async urge(id: number) {
    // 校验 id 是否存在
    let res = await this.entityManager.findOneBy(Booking, {
      id
    });
    if (!res) {
      throw new BadRequestException(`未找到id为${id}的预定记录`);
    }
    const flag = await this.redisService.get('urge_' + id);

    if (flag) {
      return '半小时内只能催办一次，请耐心等待';
    }

    let email = await this.redisService.get('admin_email');

    if (!email) {
      const admin = await this.entityManager.findOne(User, {
        select: {
          email: true
        },
        where: {
          isAdmin: true
        }
      });
      if (!admin) {
        throw new BadRequestException('管理员邮箱繁忙，请稍后再试');
      }

      email = admin.email

      this.redisService.set('admin_email', admin.email);
    }

    this.emailService.sendMail({
      to: email,
      subject: '预定申请催办提醒',
      html: `id 为 ${id} 的预定申请正在等待审批`
    });

    this.redisService.set('urge_' + id, 1, 60 * 30);
  }

}
