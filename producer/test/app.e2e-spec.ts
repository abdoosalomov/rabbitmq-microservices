import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { RabbitmqService } from '../src/rabbitmq/rabbitmq.service';

const mockRabbitmqService = { publish: jest.fn().mockResolvedValue(undefined) };

describe('Producer (e2e)', () => {
    let app: INestApplication<App>;

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        })
            .overrideProvider(RabbitmqService)
            .useValue(mockRabbitmqService)
            .compile();

        app = moduleFixture.createNestApplication();
        app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
        await app.init();
    });

    afterAll(async () => {
        await app.close();
    });

    beforeEach(() => jest.clearAllMocks());

    it('POST /messages → 201 with uuid', async () => {
        const res = await request(app.getHttpServer())
            .post('/messages')
            .send({ content: 'hello e2e' })
            .expect(201);

        expect(res.body.id).toMatch(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
        );
        expect(mockRabbitmqService.publish).toHaveBeenCalledTimes(1);
    });

    it('POST /messages → 400 if content missing', async () => {
        await request(app.getHttpServer())
            .post('/messages')
            .send({})
            .expect(400);
    });

    it('POST /messages → 400 if content is empty string', async () => {
        await request(app.getHttpServer())
            .post('/messages')
            .send({ content: '' })
            .expect(400);
    });
});
