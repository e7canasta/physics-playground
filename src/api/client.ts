import type { APICommandResponse, APIErrorResponse } from '@/types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

class APIClient {
  private baseURL: string;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  async executeCommand(command: string): Promise<APICommandResponse> {
    console.log('[APIClient] Sending request to:', `${this.baseURL}/api/execute`);
    console.log('[APIClient] Command:', command);

    try {
      const response = await fetch(`${this.baseURL}/api/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ command }),
      });

      console.log('[APIClient] Response status:', response.status);

      if (!response.ok) {
        const error: APIErrorResponse = await response.json();
        console.error('[APIClient] Error response:', error);
        throw new Error(error.detail || 'Command execution failed');
      }

      const data = await response.json();
      console.log('[APIClient] Success response:', data);
      return data;
    } catch (error) {
      console.error('[APIClient] Fetch error:', error);
      throw error;
    }
  }

  async healthCheck(): Promise<{ status: string }> {
    const response = await fetch(`${this.baseURL}/`);
    return response.json();
  }
}

export const apiClient = new APIClient(API_URL);
