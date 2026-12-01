import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateMeetingRoomDto } from './dto/create-meeting-room.dto.js';
import { UpdateMeetingRoomDto } from './dto/update-meeting-room.dto.js';
import { InjectEntityManager, InjectRepository } from "@nestjs/typeorm";
import { MeetingRoom, Booking } from "./entities/meeting-room.entity.js";
import { EntityManager, Repository } from 'typeorm';

@Injectable()
export class MeetingRoomService {

  @InjectRepository(MeetingRoom)
  private repository: Repository<MeetingRoom>;
  initData() {
    const room1 = new MeetingRoom();
    room1.name = '木星';
    room1.capacity = 10;
    room1.equipment = '白板';
    room1.location = '一层西';

    const room2 = new MeetingRoom();
    room2.name = '金星';
    room2.capacity = 5;
    room2.equipment = '';
    room2.location = '二层东';

    const room3 = new MeetingRoom();
    room3.name = '天王星';
    room3.capacity = 30;
    room3.equipment = '白板，电视';
    room3.location = '三层东';

    this.repository.save([room1, room2, room3])
  }

  async find(pageNo: number, pageSize: number) {
    if (pageNo < 1) {
      throw new BadRequestException('页码最小为 1');
    }
    const skipCount = (pageNo - 1) * pageSize;

    const [meetingRooms, totalCount] = await this.repository.findAndCount({
      skip: skipCount,
      take: pageSize
    });

    return {
      meetingRooms,
      totalCount
    }
  }

  async create(meetingRoomDto: CreateMeetingRoomDto) {
    return await this.repository.insert(meetingRoomDto);
  }

  async update(meetingRoomDto: UpdateMeetingRoomDto) {
    const meetingRoom = await this.repository.findOneBy({
      id: meetingRoomDto.id,
    });

    if (!meetingRoom) {
      throw new NotFoundException('会议室不存在');
    }

    // 只覆盖传了的字段（optional 字段保护）
    Object.assign(meetingRoom, {
      name: meetingRoomDto.name ?? meetingRoom.name,
      capacity: meetingRoomDto.capacity ?? meetingRoom.capacity,
      location: meetingRoomDto.location ?? meetingRoom.location,
      description: meetingRoomDto.description ?? meetingRoom.description,
      equipment: meetingRoomDto.equipment ?? meetingRoom.equipment,
    });

    await this.repository.save(meetingRoom);
    return 'success';
  }

  async findById(id: number) {
    return this.repository.findOneBy({
      id
    });
  }

  @InjectEntityManager()
  entityManager: EntityManager;
  async delete(id: number) {
    // const bookings = await this.entityManager.findBy(Booking, {
    //   room: {
    //     id: id
    //   }
    // });

    // for (let i = 0; i < bookings.length; i++) {
    //   this.entityManager.delete(Booking, bookings[i].id);
    // }
    let room = await this.repository.findOneBy({
      id
    });
    if (!room) {
      throw new NotFoundException(`${id} meeting-room is not found`);
    }
    await this.repository.delete(id);
    return 'success';
  }

}
