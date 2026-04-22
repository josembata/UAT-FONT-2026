import useLookupCrud from "./useLookupCrud";

export interface InvestorType {
  id: number;
  investorTypeCode: string;
  investorTypeName: string;
  isActive: boolean;
  createdAt: string;
}

export interface CreateInvestorTypeDTO {
  investorTypeCode: string;
  investorTypeName: string;
  isActive: boolean;
}

export default function useInvestorTypes() {
  const crud = useLookupCrud<InvestorType, CreateInvestorTypeDTO>("/investor/investor-types");
  return {
    investorTypes: crud.items,
    loading: crud.loading,
    error: crud.error,
    fetchInvestorTypes: crud.fetchAll,
    createInvestorType: crud.createItem,
    updateInvestorType: crud.updateItem,
    deleteInvestorType: crud.deleteItem,
  };
}
