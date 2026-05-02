import { Test, TestingModule } from '@nestjs/testing';
import { MessagesService } from './messages.service';
import { MESSAGE_PUBLISHER_PORT } from './ports/message-publisher.port';
import { PROCESSED_MESSAGE_REPOSITORY_PORT } from './ports/processed-message-repository.port';

const mockMessagePublisher = { publishToTelegramQueue: jest.fn() };
const mockProcessedMessageRepository = {
    isDuplicate: jest.fn(),
    markProcessed: jest.fn(),
};

describe('MessagesService', () => {
    let service: MessagesService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                MessagesService,
                {
                    provide: MESSAGE_PUBLISHER_PORT,
                    useValue: mockMessagePublisher,
                },
                {
                    provide: PROCESSED_MESSAGE_REPOSITORY_PORT,
                    useValue: mockProcessedMessageRepository,
                },
            ],
        }).compile();

        service = module.get<MessagesService>(MessagesService);
        jest.clearAllMocks();
    });

    it('should forward message to telegram queue', async () => {
        mockProcessedMessageRepository.isDuplicate.mockResolvedValue(false);
        mockMessagePublisher.publishToTelegramQueue.mockResolvedValue(undefined);
        mockProcessedMessageRepository.markProcessed.mockResolvedValue(undefined);
        const payload = { id: 'abc-123', content: 'hello' };

        await service.handleMessage(payload);

        expect(mockMessagePublisher.publishToTelegramQueue).toHaveBeenCalledWith(
            payload,
        );
        expect(mockProcessedMessageRepository.markProcessed).toHaveBeenCalledWith(
            'abc-123',
        );
    });

    it('should skip duplicate message', async () => {
        mockProcessedMessageRepository.isDuplicate.mockResolvedValue(true);
        const payload = { id: 'dup-456', content: 'hello' };

        await service.handleMessage(payload);

        expect(mockMessagePublisher.publishToTelegramQueue).not.toHaveBeenCalled();
        expect(
            mockProcessedMessageRepository.markProcessed,
        ).not.toHaveBeenCalled();
    });

    it('should not mark processed if publish fails', async () => {
        mockProcessedMessageRepository.isDuplicate.mockResolvedValue(false);
        mockMessagePublisher.publishToTelegramQueue.mockRejectedValue(
            new Error('RMQ down'),
        );

        await expect(
            service.handleMessage({ id: 'abc-123', content: 'hello' }),
        ).rejects.toThrow('RMQ down');

        expect(
            mockProcessedMessageRepository.markProcessed,
        ).not.toHaveBeenCalled();
    });
});
