import React from "react";
import { get, type ApiResult } from "./client";

// One page of a list endpoint, refetched whenever the path (and so the page or filter) changes. State is set only in
// the request's callback, never synchronously in the effect.
const useList = <T>(path: string) => {
  const [rows, setRows] = React.useState<T[] | null>(null);
  const [error, setError] = React.useState<string[]>([]);

  const apply = React.useCallback((result: ApiResult<T[]>) => {
    if (result.ok) {
      setRows(result.data);
      setError([]);
    } else {
      setRows([]);
      setError(result.problem.generalMessages());
    }
  }, []);

  React.useEffect(() => {
    get<T[]>(path).then(apply);
  }, [path, apply]);

  const reload = React.useCallback(() => get<T[]>(path).then(apply), [path, apply]);

  return { rows, error, reload };
};

export default useList;
