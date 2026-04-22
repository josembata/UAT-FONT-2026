import useLookupCrud from "./useLookupCrud";

export interface RiskCategory {
  id: number;
  riskCode: string;
  riskName: string;
  riskRank: number | null;
  description: string | null;
  createdAt: string;
}

export interface CreateRiskCategoryDTO {
  riskCode: string;
  riskName: string;
  riskRank?: number;
  description?: string;
}

export default function useRiskCategories() {
  const crud = useLookupCrud<RiskCategory, CreateRiskCategoryDTO>("/investor/risk-categories");
  return {
    riskCategories: crud.items,
    loading: crud.loading,
    error: crud.error,
    fetchRiskCategories: crud.fetchAll,
    createRiskCategory: crud.createItem,
    updateRiskCategory: crud.updateItem,
    deleteRiskCategory: crud.deleteItem,
  };
}
