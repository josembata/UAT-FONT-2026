import useLookupCrud from "./useLookupCrud";

export interface TransactionType {
  id: number;
  typeCode: string;
  typeName: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface CreateTransactionTypeDTO {
  typeCode: string;
  typeName: string;
  description?: string;
  isActive: boolean;
}

export default function useTransactionTypes() {
  const crud = useLookupCrud<TransactionType, CreateTransactionTypeDTO>("/transaction/transaction-types");
  return {
    transactionTypes: crud.items,
    loading: crud.loading,
    error: crud.error,
    fetchTransactionTypes: crud.fetchAll,
    createTransactionType: crud.createItem,
    updateTransactionType: crud.updateItem,
    deleteTransactionType: crud.deleteItem,
  };
}
