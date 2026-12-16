import { useQuery } from '@tanstack/react-query';
import { listFuelLogs, type ListFuelLogsParams } from './api';

export const fuelLogKeys = {
  all: ['admin', 'fuel-logs'] as const,
  lists: () => [...fuelLogKeys.all, 'list'] as const,
  list: (params: ListFuelLogsParams) => [...fuelLogKeys.lists(), params] as const,
};

export function useFuelLogs(params: ListFuelLogsParams) {
  return useQuery({
    queryKey: fuelLogKeys.list(params),
    queryFn: () => listFuelLogs(params),
  });
}