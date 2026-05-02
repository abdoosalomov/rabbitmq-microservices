import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { RmqContext } from '@nestjs/microservices';
import { MESSAGE_TELEGRAM } from './notificatons.constants';

const mockNotificationsService = { sendMessage: jest.fn() };

const makeCtx = (retryCount?: number) => {
    const ack = jest.fn();
    const publish = jest.fn();

    const msg = {
        fields: { exchange: '', routingKey: 'telegram.key' },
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

describe('NotificationsController', () => {
    let controller: NotificationsController;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            controllers: [NotificationsController],
            providers: [
                { provide: NotificationsService, useValue: mockNotificationsService },
            ],
        }).compile();

        controller = module.get<NotificationsController>(NotificationsController);
        jest.clearAllMocks();
    });

    const payload = { id: 'abc-123', content: 'hello' };

    it('should ack on successful send', async () => {
        mockNotificationsService.sendMessage.mockResolvedValue(undefined);
        const { ctx, ack } = makeCtx(1);

        await controller.handleMessage(payload, ctx);

        expect(ack).toHaveBeenCalled();
    });

    it('should ack and republish with incremented retry count on failure', async () => {
        mockNotificationsService.sendMessage.mockRejectedValue(new Error('Telegram down'));
        const { ctx, ack, publish } = makeCtx(1);

        await controller.handleMessage(payload, ctx);

        expect(ack).toHaveBeenCalled();
        expect(publish).toHaveBeenCalledWith(
            '',
            'telegram.key',
            expect.any(Buffer),
            expect.objectContaining({
                headers: expect.objectContaining({ 'x-retry-count': 2 }),
            }),
        );
    });

    it('should ack and not republish after MAX_RETRIES', async () => {
        mockNotificationsService.sendMessage.mockRejectedValue(new Error('Telegram down'));
        const { ctx, ack, publish } = makeCtx(3);

        await controller.handleMessage(payload, ctx);

        expect(ack).toHaveBeenCalled();
        expect(publish).not.toHaveBeenCalled();
    });

    it('should include correct event pattern in republished message', async () => {
        mockNotificationsService.sendMessage.mockRejectedValue(new Error('fail'));
        const { ctx, publish } = makeCtx(1);

        await controller.handleMessage(payload, ctx);

        const body = JSON.parse((publish.mock.calls[0][2] as Buffer).toString());
        expect(body.pattern).toBe(MESSAGE_TELEGRAM);
        expect(body.data).toEqual(payload);
    });
});
