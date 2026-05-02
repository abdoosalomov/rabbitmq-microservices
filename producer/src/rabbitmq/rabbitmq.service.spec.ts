import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqplib';
import { RabbitmqService } from './rabbitmq.service';

jest.mock('amqplib');

describe('RabbitmqService', () => {
    let service: RabbitmqService;

    const mockSendToQueue = jest.fn();
    const mockAssertQueue = jest.fn().mockResolvedValue({});
    const mockChannelClose = jest.fn().mockResolvedValue(undefined);
    const mockConnectionClose = jest.fn().mockResolvedValue(undefined);

    const mockChannel = {
        assertQueue: mockAssertQueue,
        sendToQueue: mockSendToQueue,
        close: mockChannelClose,
        on: jest.fn(),
    };

    const mockConnection = {
        createConfirmChannel: jest.fn().mockResolvedValue(mockChannel),
        close: mockConnectionClose,
        on: jest.fn(),
    };

    beforeEach(async () => {
        jest.clearAllMocks();
        (amqp.connect as jest.Mock).mockResolvedValue(mockConnection);
        mockConnection.createConfirmChannel.mockResolvedValue(mockChannel);
        mockAssertQueue.mockResolvedValue({});

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                RabbitmqService,
                {
                    provide: ConfigService,
                    useValue: {
                        getOrThrow: (key: string) =>
                            ({ RABBITMQ_URL: 'amqp://localhost', RABBITMQ_QUEUE: 'test_queue' })[key],
                    },
                },
            ],
        }).compile();

        service = module.get<RabbitmqService>(RabbitmqService);
        await service.onModuleInit();
    });

    it('should connect and create confirm channel on init', () => {
        expect(amqp.connect).toHaveBeenCalledWith('amqp://localhost');
        expect(mockConnection.createConfirmChannel).toHaveBeenCalled();
        expect(mockAssertQueue).toHaveBeenCalledWith('test_queue', { durable: true });
    });

    it('should resolve when broker acks message', async () => {
        mockSendToQueue.mockImplementation((_q, _c, _o, cb: (err: null) => void) => cb(null));

        await expect(service.publish('message.created', { id: '1' })).resolves.toBeUndefined();
    });

    it('should reject when broker nacks message', async () => {
        const nackErr = new Error('broker nack');
        mockSendToQueue.mockImplementation((_q, _c, _o, cb: (err: Error) => void) => cb(nackErr));

        await expect(service.publish('message.created', { id: '1' })).rejects.toThrow('broker nack');
    });

    it('should send correct NestJS envelope to queue', async () => {
        mockSendToQueue.mockImplementation((_q, _c, _o, cb: (err: null) => void) => cb(null));
        const message = { id: 'abc', content: 'hello' };

        await service.publish('message.created', message);

        const [queue, content, options] = mockSendToQueue.mock.calls[0] as [string, Buffer, Record<string, unknown>];
        expect(queue).toBe('test_queue');
        expect(JSON.parse(content.toString())).toEqual({ pattern: 'message.created', data: message });
        expect(options).toMatchObject({ persistent: true, contentType: 'application/json' });
    });

    it('should close channel and connection on destroy', async () => {
        await service.onModuleDestroy();

        expect(mockChannelClose).toHaveBeenCalled();
        expect(mockConnectionClose).toHaveBeenCalled();
    });
});
