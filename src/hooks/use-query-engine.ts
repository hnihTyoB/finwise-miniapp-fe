import { useMutation } from "@tanstack/react-query";
import { queryService } from "@/services/query.service";
import { QueryAST } from "@/types/query";

export function useParseQuery() {
  return useMutation({
    mutationFn: (query: string) => queryService.parse(query),
  });
}

export function useExecuteQuery() {
  return useMutation({
    mutationFn: (params: { query?: string; ast?: QueryAST }) => queryService.execute(params),
  });
}
