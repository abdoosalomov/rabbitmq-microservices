import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsService } from './notifications.service';
import { TELEGRAM_NOTIFIER_PORT } from './ports/telegram-notifier.port';

const mockTelegramNotifier = { send: jest.fn() };

describe('NotificationsService', () => {
    let service: NotificationsService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                NotificationsService,
                {
                    provide: TELEGRAM_NOTIFIER_PORT,
                    useValue: mockTelegramNotifier,
                },
            ],
        }).compile();

        service = module.get<NotificationsService>(NotificationsService);
        jest.clearAllMocks();
    });

    const payload = { id: 'abc-123', content: 'hello' };

    it('should send message via notifier port', async () => {
        mockTelegramNotifier.send.mockResolvedValue(undefined);

        await service.sendMessage(payload, 1);

        expect(mockTelegramNotifier.send).toHaveBeenCalledWith(payload);
    });

    it('should throw if notifier fails', async () => {
        mockTelegramNotifier.send.mockRejectedValue(new Error('Network error'));

        await expect(service.sendMessage(payload, 1)).rejects.toThrow('Network error');
    });
});
