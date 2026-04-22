import useLookupCrud from "./useLookupCrud";

export interface InvestorStatus {
  id: number;
  statusCode: string;
  statusName: string;
  description: string | null;
  createdAt: string;
}

export interface CreateInvestorStatusDTO {
  statusCode: string;
  statusName: string;
  description?: string;
}

export default function useInvestorStatuses() {
  const crud = useLookupCrud<InvestorStatus, CreateInvestorStatusDTO>("/investor/investor-statuses");
  return {
    investorStatuses: crud.items,
    loading: crud.loading,
    error: crud.error,
    fetchInvestorStatuses: crud.fetchAll,
    createInvestorStatus: crud.createItem,
    updateInvestorStatus: crud.updateItem,
    deleteInvestorStatus: crud.deleteItem,
  };
}
