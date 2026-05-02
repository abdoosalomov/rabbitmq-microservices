import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsService } from './notifications.service';
import { HttpService } from '../http/http.service';
import { ConfigService } from '@nestjs/config';

const mockHttpService = { post: jest.fn() };
const mockConfigService = {
    getOrThrow: jest.fn((key: string) => {
        if (key === 'TELEGRAM_BOT_TOKEN') return 'test-token';
        if (key === 'TELEGRAM_CHAT_ID') return '12345';
        throw new Error(`Unknown config key: ${key}`);
    }),
};

describe('NotificationsService', () => {
    let service: NotificationsService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                NotificationsService,
                { provide: HttpService, useValue: mockHttpService },
                { provide: ConfigService, useValue: mockConfigService },
            ],
        }).compile();

        service = module.get<NotificationsService>(NotificationsService);
        jest.clearAllMocks();
    });

    const payload = { id: 'abc-123', content: 'hello' };

    it('should post to telegram API with correct params', async () => {
        mockHttpService.post.mockResolvedValue({});

        await service.sendMessage(payload, 1);

        expect(mockHttpService.post).toHaveBeenCalledWith(
            expect.stringContaining('test-token/sendMessage'),
            expect.objectContaining({
                chat_id: '12345',
                parse_mode: 'HTML',
                text: expect.stringContaining('abc-123'),
            }),
        );
    });

    it('should throw if http post fails', async () => {
        mockHttpService.post.mockRejectedValue(new Error('Network error'));

        await expect(service.sendMessage(payload, 1)).rejects.toThrow('Network error');
    });
});
