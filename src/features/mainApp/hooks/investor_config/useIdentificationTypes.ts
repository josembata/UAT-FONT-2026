import useLookupCrud from "./useLookupCrud";

export interface IdentificationType {
  id: number;
  idTypeCode: string;
  idTypeName: string;
  isActive: boolean;
  createdAt: string;
}

export interface CreateIdentificationTypeDTO {
  idTypeCode: string;
  idTypeName: string;
  isActive: boolean;
}

export default function useIdentificationTypes() {
  const crud = useLookupCrud<IdentificationType, CreateIdentificationTypeDTO>("/investor/identification-types");
  return {
    identificationTypes: crud.items,
    loading: crud.loading,
    error: crud.error,
    fetchIdentificationTypes: crud.fetchAll,
    createIdentificationType: crud.createItem,
    updateIdentificationType: crud.updateItem,
    deleteIdentificationType: crud.deleteItem,
  };
}
