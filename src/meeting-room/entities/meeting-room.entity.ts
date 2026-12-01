import { 
    Column, CreateDateColumn, Entity, 
    PrimaryGeneratedColumn, UpdateDateColumn,
    ManyToOne
} from "typeorm";
import { User } from '../../users/entities/user.entity.js';

@Entity()
export class MeetingRoom {
    
    @PrimaryGeneratedColumn({
        comment: '会议室ID'
    })
    id: number;

    @Column({
        length: 50,
        comment: '会议室名字'
    })
    name: string;

    @Column({
        comment: '会议室容量'
    })
    capacity: number;

    @Column({
        length: 50,
        comment: '会议室位置'
    })
    location: string;

    @Column({
        length: 50,
        comment: '设备',
        default: ''
    })
    equipment: string;

    @Column({
        length: 100,
        comment: '描述',
        default: ''
    })
    description: string;

    @Column({
        comment: '是否被预订',
        default: false
    })
    isBooked: boolean;

    @CreateDateColumn({
        comment: '创建时间'
    })
    createTime: Date;

    @UpdateDateColumn({
        comment: '更新时间'
    })
    updateTime: Date;
}

export enum BookingStatus {
  PENDING = 'pending',     // 待审批
  APPROVED = 'approved',   // 已通过
  REJECTED = 'rejected',   // 已拒绝
  CANCELLED = 'cancelled', // 已取消
}

@Entity()
export class Booking {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ comment: '会议开始时间' })
  startTime: Date;

  @Column({ comment: '会议结束时间' })
  endTime: Date;

  @Column({
    type: 'enum',
    enum: BookingStatus,
    default: BookingStatus.PENDING,
    comment: '预订状态',
  })
  status: BookingStatus;

  @Column({ nullable: true, comment: '备注' })
  note: string;

  @CreateDateColumn()
  createTime: Date;

  @UpdateDateColumn()
  updateTime: Date;

  // 谁订的
  @ManyToOne(() => User)
  user: User;

  // 订的哪个会议室
  @ManyToOne(() => MeetingRoom, { onDelete: 'CASCADE' })
  room: MeetingRoom;
}
