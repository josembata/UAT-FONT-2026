import useLookupCrud from "./useLookupCrud";

export interface KycStatus {
  id: number;
  statusCode: string;
  statusName: string;
  description: string | null;
  createdAt: string;
}

export interface CreateKycStatusDTO {
  statusCode: string;
  statusName: string;
  description?: string;
}

export default function useKycStatuses() {
  const crud = useLookupCrud<KycStatus, CreateKycStatusDTO>("/investor/kyc-statuses");
  return {
    kycStatuses: crud.items,
    loading: crud.loading,
    error: crud.error,
    fetchKycStatuses: crud.fetchAll,
    createKycStatus: crud.createItem,
    updateKycStatus: crud.updateItem,
    deleteKycStatus: crud.deleteItem,
  };
}
