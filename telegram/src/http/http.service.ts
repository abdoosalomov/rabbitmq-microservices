import { Injectable, Logger } from '@nestjs/common';
import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';

@Injectable()
export class HttpService {
    private readonly logger = new Logger(HttpService.name);
    private readonly client: AxiosInstance;

    constructor() {
        this.client = axios.create({
            timeout: 15_000,
            headers: {
                'Content-Type': 'application/json',
            },
        });

        this.client.interceptors.request.use((config) => {
            this.logger.debug({
                type: 'HTTP_REQUEST',
                method: config.method?.toUpperCase(),
                url: this.maskSensitiveUrl(config.url),
                body: this.toRawLogBody(config.data),
            });

            return config;
        });

        this.client.interceptors.response.use(
            (response) => {
                this.logger.debug({
                    type: 'HTTP_RESPONSE',
                    method: response.config.method?.toUpperCase(),
                    url: this.maskSensitiveUrl(response.config.url),
                    status: response.status,
                    body: this.toRawLogBody(response.data),
                });

                return response;
            },
            (error) => {
                throw this.normalizeError(error);
            },
        );
    }

    private toRawLogBody(value: unknown): unknown {
        if (value === undefined || value === null) {
            return value;
        }

        if (typeof value === 'string') {
            try {
                return JSON.parse(value);
            } catch {
                return value;
            }
        }

        return value;
    }

    private maskSensitiveUrl(url?: string): string | undefined {
        if (!url) {
            return undefined;
        }

        return url.replaceAll(/bot[^/]+/g, 'bot***');
    }

    async post<TResponse, TBody = unknown>(
        url: string,
        body?: TBody,
        config?: AxiosRequestConfig,
    ): Promise<TResponse> {
        const response = await this.client.post<TResponse>(url, body, config);
        return response.data;
    }

    private normalizeError(error: unknown) {
        if (!axios.isAxiosError(error)) {
            return error instanceof Error
                ? error
                : new Error('Unknown HTTP error');
        }

        const status = error.response?.status;
        const method = error.config?.method?.toUpperCase();
        const url = this.maskSensitiveUrl(error.config?.url);
        const responseBody = error.response?.data;

        const message = [
            'External HTTP request failed',
            method && `method=${method}`,
            url && `url=${url}`,
            status && `status=${status}`,
            error.message && `message=${error.message}`,
            responseBody !== undefined &&
                `body=${this.safeStringify(responseBody)}`,
        ]
            .filter(Boolean)
            .join(' | ');

        this.logger.error(message);

        // return new Error(message);
    }

    private safeStringify(value: unknown): string {
        if (typeof value === 'string') {
            return value;
        }

        try {
            return JSON.stringify(value);
        } catch {
            return '[Unserializable response body]';
        }
    }
}
