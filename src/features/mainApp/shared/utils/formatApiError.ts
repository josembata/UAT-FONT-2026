import axios from "axios";

export interface FriendlyApiError {
  title: string;
  message: string;
  details?: string;
  field?: string;
}

const FIELD_LABELS: Record<string, string> = {
  account_number: "Account number",
  account_name: "Account name",
  account_code: "Account code",
  bank_name: "Bank name",
  branch_name: "Branch name",
  business_date: "Business date",
  contact_name: "Contact name",
  country_code: "Country code",
  currency_code: "Currency code",
  document_name: "Document name",
  investor_code: "Investor code",
  fund_id: "Fund",
  fund_code: "Fund code",
  id_number: "Identification number",
  email: "Email",
  full_name: "Full name",
  investor_id: "Investor",
  username: "Username",
  nav_date: "NAV date",
  parameter_code: "Parameter code",
  permission_code: "Permission code",
  permission_name: "Permission name",
  role_code: "Role code",
  role_name: "Role name",
  status_code: "Status code",
  type_code: "Type code",
  document_code: "Document code",
  id_type_code: "Identification type code",
  user_id: "User",
};

const TABLE_LABELS: Record<string, string> = {
  funds: "fund",
  fund_bank_accounts: "fund bank account",
  fund_parameters: "fund parameter",
  investor_accounts: "investor account",
  investor_bank_accounts: "investor bank account",
  investor_contacts: "investor contact",
  investor_documents: "investor document",
  investor_identifications: "investor identification",
  investor_nominees: "investor nominee",
  investors: "investor",
  nav_prices: "NAV price",
  subscriptions: "subscription",
  redemptions: "redemption",
  transaction_approvals: "transaction approval",
  user_permissions: "user permission",
  role_permissions: "role permission",
  users: "user",
  roles: "role",
  permissions: "permission",
};

export function formatApiError(error: unknown, fallbackMessage = "Something went wrong while saving."): FriendlyApiError {
  const rawMessage = extractRawMessage(error);
  if (!rawMessage) {
    return {
      title: "Save Failed",
      message: fallbackMessage,
    };
  }

  const duplicateMatch = rawMessage.match(/Key \(([^)]+)\)=\(([^)]+)\) already exists\./i);
  if (duplicateMatch) {
    const fieldNames = duplicateMatch[1].split(",").map((part) => part.trim()).filter(Boolean);
    const fieldValues = duplicateMatch[2].split(",").map((part) => part.trim()).filter(Boolean);
    const fieldLabels = fieldNames.map((fieldName) => FIELD_LABELS[fieldName] || toLabel(fieldName));

    if (fieldNames.length > 1) {
      const joinedLabels = joinLabels(fieldLabels);
      const joinedPairs = fieldLabels.map((label, index) => `${label} '${fieldValues[index] || "-"}'`).join(", ");
      return {
        title: "Duplicate Record",
        message: `A record with the same ${joinedLabels} already exists.`,
        details: `${rawMessage}\n\nConflicting values: ${joinedPairs}`,
      };
    }

    const fieldName = fieldNames[0];
    const fieldValue = fieldValues[0] || "";
    const fieldLabel = fieldLabels[0];
    return {
      title: "Duplicate Value",
      message: `${fieldLabel} '${fieldValue}' already exists. Use a different value and try again.`,
      details: rawMessage,
      field: toCamelCase(fieldName),
    };
  }

  const foreignKeyDeleteMatch = rawMessage.match(/update or delete on table "([^"]+)" violates foreign key constraint "([^"]+)" on table "([^"]+)"/i);
  if (foreignKeyDeleteMatch) {
    const targetTable = foreignKeyDeleteMatch[1].trim();
    const dependentTable = foreignKeyDeleteMatch[3].trim();
    const targetLabel = TABLE_LABELS[targetTable] || toSentenceLabel(targetTable);
    const dependentLabel = pluralize(TABLE_LABELS[dependentTable] || toSentenceLabel(dependentTable));

    return {
      title: "Delete Blocked",
      message: `This ${targetLabel} cannot be deleted because it is still referenced by ${dependentLabel}. Remove or reassign the related records first.`,
      details: rawMessage,
    };
  }

  const validationMatch = rawMessage.match(/propertyPath=([^,}]+).*?interpolatedMessage='([^']+)'/i);
  if (validationMatch) {
    return {
      title: "Validation Error",
      message: validationMatch[2].trim(),
      details: rawMessage,
      field: validationMatch[1].trim(),
    };
  }

  return {
    title: "Save Failed",
    message: rawMessage,
    details: rawMessage,
  };
}

function extractRawMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const payload = error.response?.data;
    if (typeof payload === "string") return payload;
    if (payload && typeof payload === "object") {
      const objectPayload = payload as Record<string, unknown>;
      if (typeof objectPayload.message === "string") return objectPayload.message;
      if (typeof objectPayload.error === "string") return objectPayload.error;
    }
    if (typeof error.message === "string") return error.message;
  }

  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "";
}

function toLabel(value: string) {
  return value
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

function toSentenceLabel(value: string) {
  return toLabel(value).toLowerCase();
}

function toCamelCase(value: string) {
  return value.replace(/_([a-z])/g, (_, char: string) => char.toUpperCase());
}

function joinLabels(values: string[]) {
  if (values.length <= 1) return values[0] || "value";
  if (values.length === 2) return `${values[0]} and ${values[1]}`;
  return `${values.slice(0, -1).join(", ")}, and ${values[values.length - 1]}`;
}

function pluralize(value: string) {
  if (value.endsWith("s")) return value;
  return `${value}s`;
}