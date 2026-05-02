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

    it('should publish message and return uuid', async () => {
        mockRabbitmqService.publish.mockResolvedValue(undefined);

        const result = await service.sendMessage({ content: 'hello' });

        expect(result.id).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
        );
        expect(mockRabbitmqService.publish).toHaveBeenCalledWith(
            RabbitMQConstants.MESSAGE_CREATED_EVENT,
            { id: result.id, content: 'hello' },
        );
    });

    it('should throw if publish fails', async () => {
        mockRabbitmqService.publish.mockRejectedValue(new Error('RMQ down'));

        await expect(service.sendMessage({ content: 'hello' })).rejects.toThrow('RMQ down');
    });
});
