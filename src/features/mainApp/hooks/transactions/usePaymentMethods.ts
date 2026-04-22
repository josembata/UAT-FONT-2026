import useLookupCrud from "./useLookupCrud";

export interface PaymentMethod {
  id: number;
  methodCode: string;
  methodName: string;
  description: string | null;
  isActive: boolean;
  requiresReference: boolean;
  createdAt: string;
}

export interface CreatePaymentMethodDTO {
  methodCode: string;
  methodName: string;
  description?: string;
  isActive: boolean;
  requiresReference: boolean;
}

export default function usePaymentMethods() {
  const crud = useLookupCrud<PaymentMethod, CreatePaymentMethodDTO>("/transaction/payment-methods");
  return {
    paymentMethods: crud.items,
    loading: crud.loading,
    error: crud.error,
    fetchPaymentMethods: crud.fetchAll,
    createPaymentMethod: crud.createItem,
    updatePaymentMethod: crud.updateItem,
    deletePaymentMethod: crud.deleteItem,
  };
}
