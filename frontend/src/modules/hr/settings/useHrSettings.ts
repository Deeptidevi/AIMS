import { useQuery, useQueryClient } from "@tanstack/react-query";
import { hrSettingsService, type HrSettingsBundle } from "./hrSettingsService";

export const HR_SETTINGS_QUERY_KEY = ["hr", "settings"] as const;

export function useHrSettings() {
  const queryClient = useQueryClient();

  const query = useQuery<HrSettingsBundle>({
    queryKey: HR_SETTINGS_QUERY_KEY,
    queryFn: () => hrSettingsService.getSettings(),
  });

  const setBundle = (updater: (prev: HrSettingsBundle) => HrSettingsBundle) => {
    queryClient.setQueryData<HrSettingsBundle>(HR_SETTINGS_QUERY_KEY, (prev) =>
      prev ? updater(prev) : prev,
    );
  };

  const updateBundle = (next: HrSettingsBundle) => {
    queryClient.setQueryData<HrSettingsBundle>(HR_SETTINGS_QUERY_KEY, next);
  };

  return {
    bundle: query.data ?? null,
    isLoading: query.isLoading,
    error: query.error instanceof Error ? query.error.message : null,
    refetch: query.refetch,
    setBundle,
    updateBundle,
  };
}
