import useLookupCrud from "./useLookupCrud";

export interface InvestmentAssetClass {
  id: number;
  assetClassCode: string;
  assetClassName: string;
  description?: string | null;
  sortOrder?: number | null;
  isActive: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface SaveInvestmentAssetClassDTO {
  assetClassCode: string;
  assetClassName: string;
  description?: string;
  sortOrder?: number;
  isActive: boolean;
}

export default function useInvestmentAssetClasses() {
  const crud = useLookupCrud<InvestmentAssetClass, SaveInvestmentAssetClassDTO>("/transaction/investment-asset-classes");
  return {
    assetClasses: crud.items,
    loading: crud.loading,
    error: crud.error,
    fetchAssetClasses: crud.fetchAll,
    createAssetClass: crud.createItem,
    updateAssetClass: crud.updateItem,
    deleteAssetClass: crud.deleteItem,
  };
}