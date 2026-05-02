import { Test, TestingModule } from '@nestjs/testing';
import { MessagesService } from './messages.service';
import { RabbitmqService } from '../rabbitmq/rabbitmq.service';
import { RabbitMQConstants } from '../rabbitmq/rabbitmq.constants';

const mockRabbitmqService = {
    publish: jest.fn(),
};

describe('MessagesService', () => {
    let service: MessagesService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                MessagesService,
                { provide: RabbitmqService, useValue: mockRabbitmqService },
            ],
        }).compile();

        service = module.get<MessagesService>(MessagesService);
        jest.clearAllMocks();
    });

    it('should forward message to telegram queue', async () => {
        mockRabbitmqService.publish.mockResolvedValue(undefined);
        const payload = { id: 'abc-123', content: 'hello' };

        await service.handleMessage(payload);

        expect(mockRabbitmqService.publish).toHaveBeenCalledWith(
            RabbitMQConstants.TELEGRAM_NOTIFICATION_EVENT,
            payload,
        );
    });

    it('should throw if publish fails', async () => {
        mockRabbitmqService.publish.mockRejectedValue(new Error('RMQ down'));

        await expect(
            service.handleMessage({ id: 'abc-123', content: 'hello' }),
        ).rejects.toThrow('RMQ down');
    });

    it('should skip duplicate message', async () => {
        mockRabbitmqService.publish.mockResolvedValue(undefined);
        const payload = { id: 'dup-456', content: 'hello' };

        await service.handleMessage(payload);
        await service.handleMessage(payload);

        expect(mockRabbitmqService.publish).toHaveBeenCalledTimes(1);
    });
});
