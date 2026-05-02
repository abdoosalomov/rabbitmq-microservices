export const PROCESSED_MESSAGE_REPOSITORY_PORT = Symbol(
    'PROCESSED_MESSAGE_REPOSITORY_PORT',
);

export interface ProcessedMessageRepositoryPort {
    isDuplicate(id: string): Promise<boolean>;
    markProcessed(id: string): Promise<void>;
}
