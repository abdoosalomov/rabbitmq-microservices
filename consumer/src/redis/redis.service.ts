import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

const DEDUP_TTL_SECONDS = 86_400; // 24h

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
    private client!: Redis;

    constructor(private readonly config: ConfigService) {}

    async onModuleInit(): Promise<void> {
        this.client = new Redis(this.config.getOrThrow<string>('REDIS_URL'));
    }

    async onModuleDestroy(): Promise<void> {
        await this.client?.quit();
    }

    async isDuplicate(id: string): Promise<boolean> {
        const exists = await this.client.exists(`dedup:${id}`);
        return exists === 1;
    }

    async markProcessed(id: string): Promise<void> {
        await this.client.set(`dedup:${id}`, '1', 'EX', DEDUP_TTL_SECONDS);
    }
}
