import clientApi from "./_clientApi";
import type { UserSearchFilters, UsersSearchResponse } from "../types/api";

export async function userSearchApi(
  filters: UserSearchFilters,
  page: number,
  limit: number
): Promise<UsersSearchResponse> {
  const { data } = await clientApi.post<UsersSearchResponse>("/users/search", {
    filters,
    page,
    limit,
  });

  return data;
}
