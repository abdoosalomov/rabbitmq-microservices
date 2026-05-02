import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { RedisService } from './redis.service';

jest.mock('ioredis');

describe('RedisService', () => {
    let service: RedisService;

    const mockExists = jest.fn();
    const mockSet = jest.fn();
    const mockQuit = jest.fn().mockResolvedValue('OK');

    beforeEach(async () => {
        jest.clearAllMocks();
        (Redis as unknown as jest.Mock).mockImplementation(() => ({
            exists: mockExists,
            set: mockSet,
            quit: mockQuit,
        }));

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                RedisService,
                {
                    provide: ConfigService,
                    useValue: { getOrThrow: () => 'redis://localhost:6379' },
                },
            ],
        }).compile();

        service = module.get<RedisService>(RedisService);
        await service.onModuleInit();
    });

    it('isDuplicate returns false when key absent', async () => {
        mockExists.mockResolvedValue(0);

        await expect(service.isDuplicate('abc-123')).resolves.toBe(false);
        expect(mockExists).toHaveBeenCalledWith('dedup:abc-123');
    });

    it('isDuplicate returns true when key present', async () => {
        mockExists.mockResolvedValue(1);

        await expect(service.isDuplicate('abc-123')).resolves.toBe(true);
    });

    it('markProcessed sets key with 24h TTL', async () => {
        mockSet.mockResolvedValue('OK');

        await service.markProcessed('abc-123');

        expect(mockSet).toHaveBeenCalledWith('dedup:abc-123', '1', 'EX', 86_400);
    });

    it('onModuleDestroy quits redis client', async () => {
        await service.onModuleDestroy();

        expect(mockQuit).toHaveBeenCalled();
    });
});
