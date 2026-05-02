import { Test, TestingModule } from '@nestjs/testing';
import { MessagesService } from './messages.service';
import { RabbitmqService } from '../rabbitmq/rabbitmq.service';
import { RabbitMQConstants } from '../rabbitmq/rabbitmq.constants';
import { RedisService } from '../redis/redis.service';

const mockRabbitmqService = { publish: jest.fn() };
const mockRedisService = { isDuplicate: jest.fn(), markProcessed: jest.fn() };

describe('MessagesService', () => {
    let service: MessagesService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                MessagesService,
                { provide: RabbitmqService, useValue: mockRabbitmqService },
                { provide: RedisService, useValue: mockRedisService },
            ],
        }).compile();

        service = module.get<MessagesService>(MessagesService);
        jest.clearAllMocks();
    });

    it('should forward message to telegram queue', async () => {
        mockRedisService.isDuplicate.mockResolvedValue(false);
        mockRabbitmqService.publish.mockResolvedValue(undefined);
        mockRedisService.markProcessed.mockResolvedValue(undefined);
        const payload = { id: 'abc-123', content: 'hello' };

        await service.handleMessage(payload);

        expect(mockRabbitmqService.publish).toHaveBeenCalledWith(
            RabbitMQConstants.TELEGRAM_NOTIFICATION_EVENT,
            payload,
        );
        expect(mockRedisService.markProcessed).toHaveBeenCalledWith('abc-123');
    });

    it('should skip duplicate message', async () => {
        mockRedisService.isDuplicate.mockResolvedValue(true);
        const payload = { id: 'dup-456', content: 'hello' };

        await service.handleMessage(payload);

        expect(mockRabbitmqService.publish).not.toHaveBeenCalled();
        expect(mockRedisService.markProcessed).not.toHaveBeenCalled();
    });

    it('should not mark processed if publish fails', async () => {
        mockRedisService.isDuplicate.mockResolvedValue(false);
        mockRabbitmqService.publish.mockRejectedValue(new Error('RMQ down'));

        await expect(
            service.handleMessage({ id: 'abc-123', content: 'hello' }),
        ).rejects.toThrow('RMQ down');

        expect(mockRedisService.markProcessed).not.toHaveBeenCalled();
    });
});
