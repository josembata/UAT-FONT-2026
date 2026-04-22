import useLookupCrud from "./useLookupCrud";

export interface AccountStatus {
  id: number;
  statusCode: string;
  statusName: string;
  description: string | null;
  createdAt: string;
}

export interface CreateAccountStatusDTO {
  statusCode: string;
  statusName: string;
  description?: string;
}

export default function useAccountStatuses() {
  const crud = useLookupCrud<AccountStatus, CreateAccountStatusDTO>("/investor/account-statuses");
  return {
    statuses: crud.items,
    loading: crud.loading,
    error: crud.error,
    fetchStatuses: crud.fetchAll,
    createStatus: crud.createItem,
    updateStatus: crud.updateItem,
    deleteStatus: crud.deleteItem,
  };
}
