import {Module} from '@nestjs/common';
import {HotelService} from './hotel.service.js';

@Module({exports: [HotelService], providers: [HotelService]})
export class HotelModule {}
