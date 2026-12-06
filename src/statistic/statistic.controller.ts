import { Controller, Get, Inject, Query } from '@nestjs/common';
import { StatisticService } from './statistic.service.js';

@Controller('statistic')
export class StatisticController {

    @Inject(StatisticService)
    private statisticService: StatisticService;

    // 用户预订次数统计
    @Get('userBookingCount')
    async userBookignCount(@Query('startTime') startTime: string, @Query('endTime') endTime: string) {
        return this.statisticService.userBookingCount(startTime, endTime);
    }

    // 会议室使用次数统计
    @Get('meetingRoomUsedCount')
    async meetingRoomUsedCount(@Query('startTime') startTime: string, @Query('endTime') endTime: string) {
        return this.statisticService.meetingRoomUsedCount(startTime, endTime);
    }

}
