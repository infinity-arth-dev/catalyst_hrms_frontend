import apiClient from "@/constants/API/client";
import { MAIL_API } from "@/constants/API/api";
import { LetterHistoryResponse } from "@/types/letterTypes";

export interface GetLetterHistoryParams {
  page?: number;
  limit?: number;
  search?: string;
  letterType?: string;
  status?: string;
}

export const letterService = {
  /**
   * Send a generated PDF letter via email
   * @param formData FormData containing the PDF file and email details
   * @returns API response
   */
  sendLetterEmail: async (formData: FormData): Promise<any> => {
    try {
      const response = await apiClient.post(
        MAIL_API.SEND_LETTER_EMAIL,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
          timeout: 30000,
        },
      );
      return response.data;
    } catch (error) {
      console.error("Error in letterService.sendLetterEmail:", error);
      throw error;
    }
  },

  /**
   * Fetch sent letter history records (JSON metadata stored in MongoDB)
   */
  getLetterHistory: async (
    params: GetLetterHistoryParams = {},
  ): Promise<LetterHistoryResponse> => {
    const response = await apiClient.get(MAIL_API.GET_LETTER_HISTORY, {
      params: {
        page: params.page || 1,
        limit: params.limit || 10,
        search: params.search || undefined,
        letterType:
          params.letterType && params.letterType !== "All"
            ? params.letterType
            : undefined,
        status:
          params.status && params.status !== "All" ? params.status : undefined,
      },
    });
    return response.data;
  },
};
