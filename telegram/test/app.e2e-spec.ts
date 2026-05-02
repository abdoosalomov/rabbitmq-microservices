import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from './../src/app.module';

describe('Telegram AppModule (e2e)', () => {
    it('compiles module', async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        expect(moduleFixture).toBeDefined();
    });
});
