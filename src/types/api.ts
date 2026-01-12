import { AddParams } from './game';

export interface APIToolCall {
  name: string;
  parameters: AddParams & Record<string, any>;
}

export interface APICommandResponse {
  message?: string;
  tool_calls?: APIToolCall[];
  error?: string;
  raw_response?: string;
}

export interface APIErrorResponse {
  detail: string;
}
