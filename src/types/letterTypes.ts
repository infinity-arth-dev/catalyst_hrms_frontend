// Shared types for letter forms and templates

export interface ExtraPoint {
    title: string;
    description: string;
}

export interface LetterEmailMetadata {
    letterType?: string;
    recipientName?: string;
    employeeCode?: string;
    formData?: Record<string, any>;
}

export interface LetterHistoryRecord {
    _id: string;
    letterType: string;
    recipientName?: string;
    recipientEmail: string;
    employeeCode?: string;
    subject: string;
    message?: string;
    formData: Record<string, any>;
    status: 'Sent' | 'Failed';
    resendEmailId?: string;
    errorMessage?: string;
    sentBy?: string;
    sentByRole?: string;
    createdAt: string;
    updatedAt: string;
}

export interface LetterHistoryResponse {
    success: boolean;
    message?: string;
    data: LetterHistoryRecord[];
    meta: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}
