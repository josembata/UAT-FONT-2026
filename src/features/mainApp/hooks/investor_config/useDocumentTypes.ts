import useLookupCrud from "./useLookupCrud";

export interface DocumentType {
  id: number;
  documentCode: string;
  documentName: string;
  appliesTo: string;
  isMandatory: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface CreateDocumentTypeDTO {
  documentCode: string;
  documentName: string;
  appliesTo: string;
  isMandatory: boolean;
  isActive: boolean;
}

export default function useDocumentTypes() {
  const crud = useLookupCrud<DocumentType, CreateDocumentTypeDTO>("/investor/document-types");
  return {
    documentTypes: crud.items,
    loading: crud.loading,
    error: crud.error,
    fetchDocumentTypes: crud.fetchAll,
    createDocumentType: crud.createItem,
    updateDocumentType: crud.updateItem,
    deleteDocumentType: crud.deleteItem,
  };
}
