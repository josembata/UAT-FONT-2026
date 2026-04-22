import useLookupCrud from "./useLookupCrud";

export interface TransactionStatus {
  id: number;
  statusCode: string;
  statusName: string;
  description: string | null;
  isFinal: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface CreateTransactionStatusDTO {
  statusCode: string;
  statusName: string;
  description?: string;
  isFinal: boolean;
  isActive: boolean;
}

export default function useTransactionStatuses() {
  const crud = useLookupCrud<TransactionStatus, CreateTransactionStatusDTO>("/transaction/transaction-statuses");
  return {
    transactionStatuses: crud.items,
    loading: crud.loading,
    error: crud.error,
    fetchTransactionStatuses: crud.fetchAll,
    createTransactionStatus: crud.createItem,
    updateTransactionStatus: crud.updateItem,
    deleteTransactionStatus: crud.deleteItem,
  };
}
