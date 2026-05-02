import { Test, TestingModule } from '@nestjs/testing';
import { MessagesController } from './messages.controller';
import { MessagesService } from './messages.service';

const mockMessagesService = {
    sendMessage: jest.fn(),
};

describe('MessagesController', () => {
    let controller: MessagesController;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            controllers: [MessagesController],
            providers: [
                { provide: MessagesService, useValue: mockMessagesService },
            ],
        }).compile();

        controller = module.get<MessagesController>(MessagesController);
        jest.clearAllMocks();
    });

    it('should call service and return id', async () => {
        const id = 'test-uuid';
        mockMessagesService.sendMessage.mockResolvedValue({ id });

        const result = await controller.create({ content: 'hello' });

        expect(result).toEqual({ id });
        expect(mockMessagesService.sendMessage).toHaveBeenCalledWith({ content: 'hello' });
    });
});
