import useInvestorCrud from "./useInvestorCrud";
import { api } from "../../../../config/api";

export interface InvestorDocument {
  id: number;
  investor?: { id: number; displayName?: string } | null;
  documentType?: { id: number; documentName?: string; documentCode?: string } | null;
  documentName?: string;
  issueDate?: string;
  expiryDate?: string | null;
  remarks?: string | null;
  fileName?: string | null;
}

export interface CreateInvestorDocumentDTO {
  investorId: number;
  documentTypeId: number;
  documentName: string;
  issueDate?: string;
  expiryDate?: string;
  remarks?: string;
  file?: File;
}

export default function useInvestorDocuments() {
  const { items, loading, error, fetchItems, deleteItem } = useInvestorCrud<InvestorDocument, CreateInvestorDocumentDTO>("/investor/investor-documents");

  const toDocumentFormData = (data: Partial<CreateInvestorDocumentDTO>) => {
    const formData = new FormData();
    if (data.investorId != null) formData.append("investor.id", String(data.investorId));
    if (data.documentTypeId != null) formData.append("documentType.id", String(data.documentTypeId));
    if (data.documentName) formData.append("documentName", data.documentName);
    if (data.issueDate) formData.append("issueDate", data.issueDate);
    if (data.expiryDate) formData.append("expiryDate", data.expiryDate);
    if (data.remarks) formData.append("remarks", data.remarks);
    if (data.file) formData.append("file", data.file);
    return formData;
  };

  const createInvestorDocument = async (data: CreateInvestorDocumentDTO) => {
    const response = await api.post<InvestorDocument>("/investor/investor-documents", toDocumentFormData(data), {
      headers: { "Content-Type": "multipart/form-data" },
    });
    await fetchItems();
    return response.data;
  };

  const updateInvestorDocument = async (id: number, data: Partial<CreateInvestorDocumentDTO>) => {
    const response = await api.put<InvestorDocument>(`/investor/investor-documents/${id}`, toDocumentFormData(data), {
      headers: { "Content-Type": "multipart/form-data" },
    });
    await fetchItems();
    return response.data;
  };

  const downloadInvestorDocument = async (id: number, preferredFileName?: string) => {
    const apiBase = String(api.defaults.baseURL || "");
    const serverBase = apiBase.replace(/\/api\/?$/, "");
    const url = `${serverBase}/investor-documents/download/${id}`;

    const response = await api.get(url, { responseType: "blob" });
    const contentDisposition = response.headers["content-disposition"] as string | undefined;
    const fromHeader = contentDisposition?.match(/filename\*?=(?:UTF-8''|\")?([^\";]+)/i)?.[1];
    const decodedHeaderName = fromHeader ? decodeURIComponent(fromHeader.replace(/\"/g, "")) : undefined;
    const fileName = decodedHeaderName || preferredFileName || `investor-document-${id}`;

    const blob = new Blob([response.data], {
      type: (response.headers["content-type"] as string | undefined) || "application/octet-stream",
    });
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  };

  return {
    investorDocuments: items,
    loading,
    error,
    fetchInvestorDocuments: fetchItems,
    createInvestorDocument,
    updateInvestorDocument,
    downloadInvestorDocument,
    deleteInvestorDocument: deleteItem,
  };
}
