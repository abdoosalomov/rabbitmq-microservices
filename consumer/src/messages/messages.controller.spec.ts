import { Test, TestingModule } from '@nestjs/testing';
import { MessagesController } from './messages.controller';
import { MessagesService } from './messages.service';
import { RmqContext } from '@nestjs/microservices';
import { RabbitMQConstants } from '../rabbitmq/rabbitmq.constants';
import { ConfigService } from '@nestjs/config';

const mockMessagesService = { handleMessage: jest.fn() };
const mockConfigService = { get: jest.fn().mockReturnValue('false') };

const makeCtx = (retryCount?: number) => {
    const ack = jest.fn();
    const publish = jest.fn();

    const msg = {
        fields: { exchange: '', routingKey: 'test.key' },
        properties: {
            headers: retryCount !== undefined ? { 'x-retry-count': retryCount } : {},
        },
    };

    return {
        ctx: {
            getChannelRef: () => ({ ack, publish }),
            getMessage: () => msg,
        } as unknown as RmqContext,
        ack,
        publish,
        msg,
    };
};

describe('MessagesController', () => {
    let controller: MessagesController;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            controllers: [MessagesController],
            providers: [
                { provide: MessagesService, useValue: mockMessagesService },
                { provide: ConfigService, useValue: mockConfigService },
            ],
        }).compile();

        controller = module.get<MessagesController>(MessagesController);
        jest.clearAllMocks();
        mockConfigService.get.mockReturnValue('false');
    });

    const payload = { id: 'abc-123', content: 'hello' };

    it('should ack on success', async () => {
        mockMessagesService.handleMessage.mockResolvedValue(undefined);
        const { ctx, ack } = makeCtx();

        await controller.handleMessage(payload, ctx);

        expect(ack).toHaveBeenCalled();
    });

    it('should ack and republish with incremented retry count on failure', async () => {
        mockMessagesService.handleMessage.mockRejectedValue(new Error('fail'));
        const { ctx, ack, publish } = makeCtx(0);

        await controller.handleMessage(payload, ctx);

        expect(ack).toHaveBeenCalled();
        expect(publish).toHaveBeenCalledWith(
            '',
            'test.key',
            expect.any(Buffer),
            expect.objectContaining({
                headers: expect.objectContaining({ 'x-retry-count': 1 }),
            }),
        );
    });

    it('should ack and not republish after MAX_RETRIES', async () => {
        mockMessagesService.handleMessage.mockRejectedValue(new Error('fail'));
        const { ctx, ack, publish } = makeCtx(3);

        await controller.handleMessage(payload, ctx);

        expect(ack).toHaveBeenCalled();
        expect(publish).not.toHaveBeenCalled();
    });

    it('should include correct event pattern in republished message', async () => {
        mockMessagesService.handleMessage.mockRejectedValue(new Error('fail'));
        const { ctx, publish } = makeCtx(1);

        await controller.handleMessage(payload, ctx);

        const publishedBody = JSON.parse(
            (publish.mock.calls[0][2] as Buffer).toString(),
        );
        expect(publishedBody.pattern).toBe(RabbitMQConstants.MESSAGE_CREATED_EVENT);
        expect(publishedBody.data).toEqual(payload);
    });

    it('should not call ack when auto-ack mode enabled', async () => {
        mockConfigService.get.mockReturnValue('true');
        mockMessagesService.handleMessage.mockResolvedValue(undefined);
        const { ctx, ack } = makeCtx();

        await controller.handleMessage(payload, ctx);

        expect(ack).not.toHaveBeenCalled();
    });
});
