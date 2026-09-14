import { apiClient } from "@/lib/api-client";
import {
  ExecuteQueryResult,
  ParseQueryResponse,
  QueryAST,
  QueryResponse,
} from "@/types/query";

function ensureSuccess<T>(response: QueryResponse<T>): QueryResponse<T> {
  if (response.success === false) {
    throw new Error(response.message || "Query request failed");
  }
  return response;
}

export const queryService = {
  async parse(query: string): Promise<QueryResponse<ParseQueryResponse>> {
    const response = await apiClient.post<QueryResponse<ParseQueryResponse>>(
      "/query/parse",
      { query },
    );
    return ensureSuccess(response.data);
  },

  async execute(params: {
    query?: string;
    ast?: QueryAST;
  }): Promise<QueryResponse<ExecuteQueryResult>> {
    const response = await apiClient.post<QueryResponse<ExecuteQueryResult>>(
      "/query/execute",
      params,
    );
    return ensureSuccess(response.data);
  },
};
