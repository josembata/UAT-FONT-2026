
import { useState, useEffect, useContext, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  FiCheckCircle,
  FiClock,
  FiUser,
  FiCreditCard,
  FiEdit2,
  FiUsers,
  FiPhone,
  FiList,
  FiPlus,
  FiTrash2,
  FiAlertCircle,
  FiRefreshCw,
  FiChevronLeft,
  FiChevronRight,
  FiHome,
  FiArrowRight,
  FiShield,
} from "react-icons/fi";
import { api, markApiErrorHandled } from "../../../../config/api";
import { AuthContextProvider } from "../../../../stores/authContext";
import useInvestorOnboarding from "../../hooks/investor_management/useInvestorOnboarding";
import type { OnboardingStatus } from "../../hooks/investor_management/useInvestorOnboarding";
import "./InvestorPortal.css";


// ─── Lookup Types ───────────────────────────────────────────────────────────
interface InvestorType {
  id: number;
  investorTypeName: string;
  investorTypeCode?: string;
}
interface Country {
  id: number;
  countryName: string;
  countryCode?: string;
}
interface Currency {
  id: number;
  currencyCode: string;
  currencyName?: string;
}
interface IdentificationType {
  id: number;
  idTypeName: string;
  idTypeCode?: string;
}

interface KycProgress {
  completionPercent: number;
  requiredMandatory: number;
  submittedMandatory: number;
  completed: boolean;
}

interface OnboardingInvestor {
  id?: number | null;
  investorType?: { id?: number | null } | null;
  firstName?: string | null;
  middleName?: string | null;
  lastName?: string | null;
  companyName?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  dateOfIncorporation?: string | null;
  countryOfResidence?: { id?: number | null } | null;
  nationality?: { id?: number | null } | null;
  mobileNumber?: string | null;
  alternatePhone?: string | null;
  email?: string | null;
  physicalAddress?: string | null;
  postalAddress?: string | null;
  city?: string | null;
  postalCode?: string | null;
  taxIdentificationNo?: string | null;
  sourceOfFunds?: string | null;
  occupation?: string | null;
  employerName?: string | null;
  website?: string | null;
  isPep?: boolean | null;
  isSanctioned?: boolean | null;
}

interface InvestorIdentificationRecord {
  id?: number | null;
  idType?: { id?: number | null } | null;
  idNumber?: string | null;
  issueDate?: string | null;
  expiryDate?: string | null;
  issueCountry?: { id?: number | null } | null;
  isPrimary?: boolean | null;
}

interface InvestorBankAccountRecord {
  id?: number | null;
  bankName?: string | null;
  branchName?: string | null;
  accountName?: string | null;
  accountNumber?: string | null;
  swiftCode?: string | null;
  iban?: string | null;
  currency?: { id?: number | null } | null;
  isPrimary?: boolean | null;
}

interface InvestorNomineeRecord {
  id?: number | null;
  fullName?: string | null;
  relationship?: string | null;
  allocationPercent?: number | string | null;
  phoneNumber?: string | null;
  email?: string | null;
}

interface InvestorContactRecord {
  id?: number | null;
  contactName?: string | null;
  designation?: string | null;
  phoneNumber?: string | null;
  email?: string | null;
  isPrimary?: boolean | null;
}

type RawKycProgress = Partial<KycProgress> & {
  completion_percent?: number | string;
  required_mandatory?: number | string;
  submitted_mandatory?: number | string;
  completion?: number | string;
  required?: number | string;
  submitted?: number | string;
};

interface OnboardingDraft {
  step: number;
  personal: PersonalForm;
  idForm: IdForm;
  bankForm: BankForm;
  nomineeForm: NomineeForm;
  contactForm: ContactForm;
}

interface ReadinessChecklist {
  ready: boolean;
  missingItems: string[];
  message: string;
}

function toNumber(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function normalizeKycProgress(input: unknown): KycProgress | null {
  if (!input || typeof input !== "object") {
    return null;
  }

  const raw = input as RawKycProgress;
  const requiredMandatory = toNumber(raw.requiredMandatory ?? raw.required_mandatory ?? raw.required);
  const submittedMandatory = toNumber(raw.submittedMandatory ?? raw.submitted_mandatory ?? raw.submitted);
  const normalizedRequired = Math.max(0, requiredMandatory);
  const normalizedSubmitted = Math.max(0, submittedMandatory);

  const completionPercent = toNumber(raw.completionPercent ?? raw.completion_percent ?? raw.completion);
  const boundedPercent = Math.max(0, Math.min(100, completionPercent));
  const completedFromRatio = normalizedRequired === 0 ? true : normalizedSubmitted >= normalizedRequired;
  const completed = typeof raw.completed === "boolean" ? raw.completed : completedFromRatio;

  return {
    completionPercent: boundedPercent,
    requiredMandatory: normalizedRequired,
    submittedMandatory: normalizedSubmitted,
    completed,
  };
}

function toInputDate(value: unknown): string {
  if (typeof value !== "string" || !value) {
    return "";
  }
  return value.split("T")[0] ?? "";
}

function pickPreferredRecord<T>(items: T[], isPreferred: (item: T) => boolean): T | null {
  if (items.length === 0) {
    return null;
  }
  return items.find(isPreferred) ?? items[0];
}

function hasDraftChanges<T extends object>(draft: T | null | undefined, blank: T): draft is T {
  if (!draft) {
    return false;
  }

  return Object.keys(blank).some((key) => {
    const typedKey = key as keyof T;
    return JSON.stringify(draft[typedKey]) !== JSON.stringify(blank[typedKey]);
  });
}

function collectReviewItems<T extends { recordId: number | null }>(items: T[], draft: T, blank: T): T[] {
  if (items.length > 0) {
    return items;
  }

  if (draft.recordId) {
    return [draft];
  }

  return hasDraftChanges(draft, blank) ? [draft] : [];
}

function needsFormSubmission<T extends { recordId: number | null }>(form: T, blank: T): boolean {
  if (form.recordId) {
    return true;
  }

  return hasDraftChanges(form, blank);
}

function trimFormValue(value: string): string {
  return value.trim();
}

function readOnboardingDraft(storageKey: string): OnboardingDraft | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) {
      return null;
    }

    return JSON.parse(raw) as OnboardingDraft;
  } catch {
    return null;
  }
}

// ─── Step Default Values ─────────────────────────────────────────────────────
const blankPersonal = {
  investorTypeId: "",
  firstName: "",
  middleName: "",
  lastName: "",
  companyName: "",
  gender: "",
  dateOfBirth: "",
  dateOfIncorporation: "",
  countryOfResidenceId: "",
  nationalityId: "",
  mobileNumber: "",
  alternatePhone: "",
  email: "",
  physicalAddress: "",
  postalAddress: "",
  city: "",
  postalCode: "",
  taxIdentificationNo: "",
  sourceOfFunds: "",
  occupation: "",
  employerName: "",
  website: "",
  isPep: false,
  isSanctioned: false,
};
const blankIdForm = {
  recordId: null as number | null,
  idTypeId: "",
  idNumber: "",
  issueDate: "",
  expiryDate: "",
  issueCountryId: "",
  isPrimary: false,
};
const blankBankForm = {
  recordId: null as number | null,
  bankName: "",
  branchName: "",
  accountName: "",
  accountNumber: "",
  swiftCode: "",
  iban: "",
  currencyId: "",
  isPrimary: false,
};
const blankNomineeForm = {
  recordId: null as number | null,
  fullName: "",
  relationship: "",
  allocationPercent: "",
  phoneNumber: "",
  email: "",
};
const blankContactForm = {
  recordId: null as number | null,
  contactName: "",
  designation: "",
  phoneNumber: "",
  email: "",
  isPrimary: false,
};

type PersonalForm = typeof blankPersonal;
type IdForm = typeof blankIdForm;
type BankForm = typeof blankBankForm;
type NomineeForm = typeof blankNomineeForm;
type ContactForm = typeof blankContactForm;

// ─── Step Config ─────────────────────────────────────────────────────────────
const WIZARD_STEPS = [
  { label: "Personal Info", icon: FiUser },
  { label: "Identification", icon: FiCreditCard },
  { label: "Bank Account", icon: FiHome },
  { label: "Nominees", icon: FiUsers },
  { label: "Contacts", icon: FiPhone },
  { label: "Review", icon: FiList },
];

// ─── Main Component ───────────────────────────────────────────────────────────
export default function InvestorPortal() {
  const authCtx = useContext(AuthContextProvider);
  const user = authCtx?.user;
  const draftStorageKey = `alpha_investor_onboarding_draft:${String(user?.username ?? user?.email ?? "guest")}`;

  const { status, setStatus, loading: onboardingLoading, saveOnboarding } = useInvestorOnboarding();
  const [initDone, setInitDone] = useState(false);
  const [step, setStep] = useState(1);
  const [investorId, setInvestorId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [kycProgress, setKycProgress] = useState<KycProgress | null>(null);
  const [kycLoading, setKycLoading] = useState(false);

  // Lookups
  const [investorTypes, setInvestorTypes] = useState<InvestorType[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [idTypes, setIdTypes] = useState<IdentificationType[]>([]);

  // Form state
  const [personal, setPersonal] = useState<PersonalForm>({
    ...blankPersonal,
    email: user?.email ?? "",
  });

  // Sub-entity session lists & forms
  const [idForm, setIdForm] = useState<IdForm>(blankIdForm);
  const [addedIds, setAddedIds] = useState<IdForm[]>([]);

  const [bankForm, setBankForm] = useState<BankForm>(blankBankForm);
  const [addedBanks, setAddedBanks] = useState<BankForm[]>([]);

  const [nomineeForm, setNomineeForm] = useState<NomineeForm>(blankNomineeForm);
  const [addedNominees, setAddedNominees] = useState<NomineeForm[]>([]);

  const [contactForm, setContactForm] = useState<ContactForm>(blankContactForm);
  const [addedContacts, setAddedContacts] = useState<ContactForm[]>([]);

  const hydratePersonal = (investor?: OnboardingInvestor | null) => {
    if (!investor) {
      return;
    }

    setPersonal({
      investorTypeId: investor.investorType?.id ? String(investor.investorType.id) : "",
      firstName: investor.firstName ?? "",
      middleName: investor.middleName ?? "",
      lastName: investor.lastName ?? "",
      companyName: investor.companyName ?? "",
      gender: investor.gender ?? "",
      dateOfBirth: toInputDate(investor.dateOfBirth),
      dateOfIncorporation: toInputDate(investor.dateOfIncorporation),
      countryOfResidenceId: investor.countryOfResidence?.id ? String(investor.countryOfResidence.id) : "",
      nationalityId: investor.nationality?.id ? String(investor.nationality.id) : "",
      mobileNumber: investor.mobileNumber ?? "",
      alternatePhone: investor.alternatePhone ?? "",
      email: investor.email ?? user?.email ?? "",
      physicalAddress: investor.physicalAddress ?? "",
      postalAddress: investor.postalAddress ?? "",
      city: investor.city ?? "",
      postalCode: investor.postalCode ?? "",
      taxIdentificationNo: investor.taxIdentificationNo ?? "",
      sourceOfFunds: investor.sourceOfFunds ?? "",
      occupation: investor.occupation ?? "",
      employerName: investor.employerName ?? "",
      website: investor.website ?? "",
      isPep: Boolean(investor.isPep),
      isSanctioned: Boolean(investor.isSanctioned),
    });
  };

  const clearRelatedLists = () => {
    setAddedIds([]);
    setAddedBanks([]);
    setAddedNominees([]);
    setAddedContacts([]);
  };

  const loadInvestorDetails = async (id: number) => {
    try {
      const draft = readOnboardingDraft(draftStorageKey);
      const [idsRes, banksRes, nomineesRes, contactsRes] = await Promise.all([
        api.get<InvestorIdentificationRecord[]>(`/investor/investor-identifications?investorId=${id}`),
        api.get<InvestorBankAccountRecord[]>(`/investor/investor-bank-accounts?investorId=${id}`),
        api.get<InvestorNomineeRecord[]>(`/investor/investor-nominees?investorId=${id}`),
        api.get<InvestorContactRecord[]>(`/investor/investor-contacts?investorId=${id}`),
      ]);

      const idRecords = idsRes.data ?? [];
      const bankRecords = banksRes.data ?? [];
      const nomineeRecords = nomineesRes.data ?? [];
      const contactRecords = contactsRes.data ?? [];

      setAddedIds(idRecords.map((item) => ({
        recordId: item.id ?? null,
        idTypeId: item.idType?.id ? String(item.idType.id) : "",
        idNumber: item.idNumber ?? "",
        issueDate: toInputDate(item.issueDate),
        expiryDate: toInputDate(item.expiryDate),
        issueCountryId: item.issueCountry?.id ? String(item.issueCountry.id) : "",
        isPrimary: Boolean(item.isPrimary),
      })));

      setAddedBanks(bankRecords.map((item) => ({
        recordId: item.id ?? null,
        bankName: item.bankName ?? "",
        branchName: item.branchName ?? "",
        accountName: item.accountName ?? "",
        accountNumber: item.accountNumber ?? "",
        swiftCode: item.swiftCode ?? "",
        iban: item.iban ?? "",
        currencyId: item.currency?.id ? String(item.currency.id) : "",
        isPrimary: Boolean(item.isPrimary),
      })));

      setAddedNominees(nomineeRecords.map((item) => ({
        recordId: item.id ?? null,
        fullName: item.fullName ?? "",
        relationship: item.relationship ?? "",
        allocationPercent: item.allocationPercent != null ? String(item.allocationPercent) : "",
        phoneNumber: item.phoneNumber ?? "",
        email: item.email ?? "",
      })));

      setAddedContacts(contactRecords.map((item) => ({
        recordId: item.id ?? null,
        contactName: item.contactName ?? "",
        designation: item.designation ?? "",
        phoneNumber: item.phoneNumber ?? "",
        email: item.email ?? "",
        isPrimary: Boolean(item.isPrimary),
      })));

      const preferredId = pickPreferredRecord(idRecords, (item) => Boolean(item.isPrimary));
      const preferredBank = pickPreferredRecord(bankRecords, (item) => Boolean(item.isPrimary));
      const preferredNominee = pickPreferredRecord(nomineeRecords, () => false);
      const preferredContact = pickPreferredRecord(contactRecords, (item) => Boolean(item.isPrimary));

      setIdForm(preferredId ? {
        recordId: preferredId.id ?? null,
        idTypeId: preferredId.idType?.id ? String(preferredId.idType.id) : "",
        idNumber: preferredId.idNumber ?? "",
        issueDate: toInputDate(preferredId.issueDate),
        expiryDate: toInputDate(preferredId.expiryDate),
        issueCountryId: preferredId.issueCountry?.id ? String(preferredId.issueCountry.id) : "",
        isPrimary: Boolean(preferredId.isPrimary),
      } : hasDraftChanges(draft?.idForm, blankIdForm) ? draft.idForm : blankIdForm);

      setBankForm(preferredBank ? {
        recordId: preferredBank.id ?? null,
        bankName: preferredBank.bankName ?? "",
        branchName: preferredBank.branchName ?? "",
        accountName: preferredBank.accountName ?? "",
        accountNumber: preferredBank.accountNumber ?? "",
        swiftCode: preferredBank.swiftCode ?? "",
        iban: preferredBank.iban ?? "",
        currencyId: preferredBank.currency?.id ? String(preferredBank.currency.id) : "",
        isPrimary: Boolean(preferredBank.isPrimary),
      } : hasDraftChanges(draft?.bankForm, blankBankForm) ? draft.bankForm : blankBankForm);

      setNomineeForm(preferredNominee ? {
        recordId: preferredNominee.id ?? null,
        fullName: preferredNominee.fullName ?? "",
        relationship: preferredNominee.relationship ?? "",
        allocationPercent: preferredNominee.allocationPercent != null ? String(preferredNominee.allocationPercent) : "",
        phoneNumber: preferredNominee.phoneNumber ?? "",
        email: preferredNominee.email ?? "",
      } : hasDraftChanges(draft?.nomineeForm, blankNomineeForm) ? draft.nomineeForm : blankNomineeForm);

      setContactForm(preferredContact ? {
        recordId: preferredContact.id ?? null,
        contactName: preferredContact.contactName ?? "",
        designation: preferredContact.designation ?? "",
        phoneNumber: preferredContact.phoneNumber ?? "",
        email: preferredContact.email ?? "",
        isPrimary: Boolean(preferredContact.isPrimary),
      } : hasDraftChanges(draft?.contactForm, blankContactForm) ? draft.contactForm : blankContactForm);
    } catch (err) {
      markApiErrorHandled(err);
      clearRelatedLists();
      setIdForm(blankIdForm);
      setBankForm(blankBankForm);
      setNomineeForm(blankNomineeForm);
      setContactForm(blankContactForm);
    }
  };

  // ── Init ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    const init = async () => {
      try {
        const draft = readOnboardingDraft(draftStorageKey);
        if (draft) {
          setStep(Math.min(6, Math.max(1, draft.step || 1)));
          if (hasDraftChanges(draft.personal, blankPersonal)) {
            setPersonal(draft.personal);
          }
          if (hasDraftChanges(draft.idForm, blankIdForm)) {
            setIdForm(draft.idForm);
          }
          if (hasDraftChanges(draft.bankForm, blankBankForm)) {
            setBankForm(draft.bankForm);
          }
          if (hasDraftChanges(draft.nomineeForm, blankNomineeForm)) {
            setNomineeForm(draft.nomineeForm);
          }
          if (hasDraftChanges(draft.contactForm, blankContactForm)) {
            setContactForm(draft.contactForm);
          }
        }

        const [onboardRes, typesRes, countriesRes, currenciesRes, idTypesRes] = await Promise.all([
          api.get<OnboardingStatus>("/investor/onboarding"),
          api.get<InvestorType[]>("/investor/investor-types"),
          api.get<Country[]>("/foundation/countries"),
          api.get<Currency[]>("/foundation/currencies"),
          api.get<IdentificationType[]>("/investor/identification-types"),
        ]);
        setStatus(onboardRes.data);
        setInvestorTypes(typesRes.data ?? []);
        setCountries(countriesRes.data ?? []);
        setCurrencies(currenciesRes.data ?? []);
        setIdTypes(idTypesRes.data ?? []);

        if (onboardRes.data.investor?.id || !hasDraftChanges(draft?.personal, blankPersonal)) {
          hydratePersonal(onboardRes.data.investor as OnboardingInvestor | null | undefined);
        }

        if (onboardRes.data.investor?.id) {
          setInvestorId(onboardRes.data.investor.id);
        } else {
          clearRelatedLists();
        }
      } catch (err) {
        markApiErrorHandled(err);
      } finally {
        setInitDone(true);
      }
    };
    void init();
  }, [draftStorageKey]);

  useEffect(() => {
    const draft: OnboardingDraft = {
      step,
      personal,
      idForm,
      bankForm,
      nomineeForm,
      contactForm,
    };

    try {
      localStorage.setItem(draftStorageKey, JSON.stringify(draft));
    } catch {
      // Ignore draft persistence failures.
    }
  }, [draftStorageKey, step, personal, idForm, bankForm, nomineeForm, contactForm]);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const isCorporate = () => {
    const t = investorTypes.find((t) => t.id === Number(personal.investorTypeId));
    const name = (t?.investorTypeName ?? "").toUpperCase();
    const code = (t?.investorTypeCode ?? "").toUpperCase();
    return name.includes("CORP") || name.includes("COMPANY") || code.includes("CORP");
  };

  const refreshStatus = async () => {
    setRefreshing(true);
    try {
      const res = await api.get<OnboardingStatus>("/investor/onboarding");
      setStatus(res.data);
      hydratePersonal(res.data.investor as OnboardingInvestor | null | undefined);

      if (res.data.investor?.id) {
        setInvestorId(res.data.investor.id);
        await loadInvestorDetails(res.data.investor.id);
        await loadKycProgress(res.data.investor.id);
      } else {
        clearRelatedLists();
      }
    } finally {
      setRefreshing(false);
    }
  };

  const loadKycProgress = async (id: number) => {
    setKycLoading(true);
    try {
      const response = await api.get<unknown>(`/investor/investors/${id}/kyc-progress`);
      setKycProgress(normalizeKycProgress(response.data));
    } catch (err) {
      markApiErrorHandled(err);
      setKycProgress(null);
    } finally {
      setKycLoading(false);
    }
  };

  useEffect(() => {
    if (!investorId) {
      setKycProgress(null);
      clearRelatedLists();
      return;
    }
    void loadInvestorDetails(investorId);
    void loadKycProgress(investorId);
  }, [investorId]);

  // ── Step 1 – Personal Info ────────────────────────────────────────────────
  const validatePersonal = (): string | null => {
    if (!personal.investorTypeId) return "Please select an investor type.";
    if (!isCorporate() && !personal.firstName) return "First name is required.";
    if (isCorporate() && !personal.companyName) return "Company name is required.";
    if (!personal.mobileNumber) return "Mobile number is required.";
    return null;
  };

  const submitPersonal = async () => {
    const err = validatePersonal();
    if (err) { setStepError(err); return; }
    setSaving(true);
    setStepError(null);
    try {
      const corp = isCorporate();
      const displayName = corp
        ? personal.companyName
        : `${personal.firstName} ${personal.lastName}`.trim() || personal.firstName;

      const payload: Record<string, unknown> = {
        investorType: { id: Number(personal.investorTypeId) },
        displayName,
        mobileNumber: personal.mobileNumber || undefined,
        email: personal.email || user?.email || undefined,
        isPep: personal.isPep,
        isSanctioned: personal.isSanctioned,
      };
      if (corp) {
        payload.companyName = personal.companyName;
        if (personal.dateOfIncorporation) payload.dateOfIncorporation = personal.dateOfIncorporation;
      } else {
        payload.firstName = personal.firstName || undefined;
        payload.middleName = personal.middleName || undefined;
        payload.lastName = personal.lastName || undefined;
        payload.gender = personal.gender || undefined;
        if (personal.dateOfBirth) payload.dateOfBirth = personal.dateOfBirth;
      }
      if (personal.countryOfResidenceId) payload.countryOfResidence = { id: Number(personal.countryOfResidenceId) };
      if (personal.nationalityId) payload.nationality = { id: Number(personal.nationalityId) };
      if (personal.physicalAddress) payload.physicalAddress = personal.physicalAddress;
      if (personal.postalAddress) payload.postalAddress = personal.postalAddress;
      if (personal.city) payload.city = personal.city;
      if (personal.postalCode) payload.postalCode = personal.postalCode;
      if (personal.taxIdentificationNo) payload.taxIdentificationNo = personal.taxIdentificationNo;
      if (personal.sourceOfFunds) payload.sourceOfFunds = personal.sourceOfFunds;
      if (personal.occupation) payload.occupation = personal.occupation;
      if (personal.employerName) payload.employerName = personal.employerName;
      if (personal.website) payload.website = personal.website;
      if (personal.alternatePhone) payload.alternatePhone = personal.alternatePhone;

      const result = await saveOnboarding(payload);
      hydratePersonal(result?.investor as OnboardingInvestor | null | undefined);
      if (result?.investor?.id) {
        setInvestorId(result.investor.id);
        setStep(2);
      } else {
        setStepError("Failed to save. No investor ID returned from server. Please refresh and try again, or contact support.");
        return;
      }
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setStepError(msg || "Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const persistIdentification = async (form: IdForm, currentInvestorId: number) => {
    const payload: Record<string, unknown> = {
      investor: { id: currentInvestorId },
      idType: { id: Number(form.idTypeId) },
      idNumber: trimFormValue(form.idNumber),
      isPrimary: form.isPrimary,
    };
    if (form.issueDate) payload.issueDate = form.issueDate;
    if (form.expiryDate) payload.expiryDate = form.expiryDate;
    if (form.issueCountryId) payload.issueCountry = { id: Number(form.issueCountryId) };

    if (form.recordId) {
      const response = await api.put<InvestorIdentificationRecord>(`/investor/investor-identifications/${form.recordId}`, payload);
      return response.data;
    }

    const response = await api.post<InvestorIdentificationRecord>("/investor/investor-identifications", payload);
    return response.data;
  };

  const persistBankAccount = async (form: BankForm, currentInvestorId: number) => {
    const payload: Record<string, unknown> = {
      investor: { id: currentInvestorId },
      bankName: form.bankName,
      accountName: form.accountName,
      accountNumber: form.accountNumber,
      isPrimary: form.isPrimary,
    };
    if (form.branchName) payload.branchName = form.branchName;
    if (form.swiftCode) payload.swiftCode = form.swiftCode;
    if (form.iban) payload.iban = form.iban;
    if (form.currencyId) payload.currency = { id: Number(form.currencyId) };

    if (form.recordId) {
      await api.put(`/investor/investor-bank-accounts/${form.recordId}`, payload);
      return;
    }

    await api.post("/investor/investor-bank-accounts", payload);
  };

  const persistNominee = async (form: NomineeForm, currentInvestorId: number) => {
    const payload: Record<string, unknown> = {
      investor: { id: currentInvestorId },
      fullName: form.fullName,
      allocationPercent: Number(form.allocationPercent),
    };
    if (form.relationship) payload.relationship = form.relationship;
    if (form.phoneNumber) payload.phoneNumber = form.phoneNumber;
    if (form.email) payload.email = form.email;

    if (form.recordId) {
      await api.put(`/investor/investor-nominees/${form.recordId}`, payload);
      return;
    }

    await api.post("/investor/investor-nominees", payload);
  };

  const persistContact = async (form: ContactForm, currentInvestorId: number) => {
    const payload: Record<string, unknown> = {
      investor: { id: currentInvestorId },
      contactName: form.contactName,
      isPrimary: form.isPrimary,
    };
    if (form.designation) payload.designation = form.designation;
    if (form.phoneNumber) payload.phoneNumber = form.phoneNumber;
    if (form.email) payload.email = form.email;

    if (form.recordId) {
      await api.put(`/investor/investor-contacts/${form.recordId}`, payload);
      return;
    }

    await api.post("/investor/investor-contacts", payload);
  };

  // ── Step 2 – Identification ───────────────────────────────────────────────
  const addIdentification = async () => {
    if (!idForm.idTypeId || !idForm.idNumber) {
      setStepError("ID type and ID number are required.");
      return;
    }
    if (!investorId) { setStepError("Investor not saved yet."); return; }
    setSaving(true);
    setStepError(null);
    try {
      await persistIdentification(idForm, investorId);
      await loadInvestorDetails(investorId);
      setIdForm(blankIdForm);
    } catch {
      setStepError(idForm.recordId ? "Failed to update identification record." : "Failed to add identification record.");
    } finally {
      setSaving(false);
    }
  };

  const editIdentification = (item: IdForm) => {
    setStepError(null);
    setIdForm({ ...item });
  };

  const deleteIdentification = async (recordId: number | null) => {
    if (!recordId || !investorId) return;
    if (!window.confirm("Delete this identification record?")) return;
    setSaving(true);
    setStepError(null);
    try {
      await api.delete(`/investor/investor-identifications/${recordId}`);
      await loadInvestorDetails(investorId);
      if (idForm.recordId === recordId) {
        setIdForm(blankIdForm);
      }
    } catch {
      setStepError("Failed to delete identification record.");
    } finally {
      setSaving(false);
    }
  };

  // ── Step 3 – Bank Account ─────────────────────────────────────────────────
  const addBankAccount = async () => {
    if (!bankForm.bankName || !bankForm.accountNumber || !bankForm.accountName) {
      setStepError("Bank name, account name and account number are required.");
      return;
    }
    if (!investorId) { setStepError("Investor not saved yet."); return; }
    setSaving(true);
    setStepError(null);
    try {
      await persistBankAccount(bankForm, investorId);
      await loadInvestorDetails(investorId);
      setBankForm(blankBankForm);
    } catch {
      setStepError(bankForm.recordId ? "Failed to update bank account record." : "Failed to add bank account record.");
    } finally {
      setSaving(false);
    }
  };

  const editBankAccount = (item: BankForm) => {
    setStepError(null);
    setBankForm({ ...item });
  };

  const deleteBankAccount = async (recordId: number | null) => {
    if (!recordId || !investorId) return;
    if (!window.confirm("Delete this bank account record?")) return;
    setSaving(true);
    setStepError(null);
    try {
      await api.delete(`/investor/investor-bank-accounts/${recordId}`);
      await loadInvestorDetails(investorId);
      if (bankForm.recordId === recordId) {
        setBankForm(blankBankForm);
      }
    } catch {
      setStepError("Failed to delete bank account record.");
    } finally {
      setSaving(false);
    }
  };

  // ── Step 4 – Nominees ─────────────────────────────────────────────────────
  const addNominee = async () => {
    if (!nomineeForm.fullName || !nomineeForm.allocationPercent) {
      setStepError("Full name and allocation percent are required.");
      return;
    }
    if (!investorId) { setStepError("Investor not saved yet."); return; }
    setSaving(true);
    setStepError(null);
    try {
      await persistNominee(nomineeForm, investorId);
      await loadInvestorDetails(investorId);
      setNomineeForm(blankNomineeForm);
    } catch {
      setStepError(nomineeForm.recordId ? "Failed to update nominee record." : "Failed to add nominee record.");
    } finally {
      setSaving(false);
    }
  };

  const editNominee = (item: NomineeForm) => {
    setStepError(null);
    setNomineeForm({ ...item });
  };

  const deleteNominee = async (recordId: number | null) => {
    if (!recordId || !investorId) return;
    if (!window.confirm("Delete this nominee record?")) return;
    setSaving(true);
    setStepError(null);
    try {
      await api.delete(`/investor/investor-nominees/${recordId}`);
      await loadInvestorDetails(investorId);
      if (nomineeForm.recordId === recordId) {
        setNomineeForm(blankNomineeForm);
      }
    } catch {
      setStepError("Failed to delete nominee record.");
    } finally {
      setSaving(false);
    }
  };

  // ── Step 5 – Contacts ─────────────────────────────────────────────────────
  const addContact = async () => {
    if (!contactForm.contactName) {
      setStepError("Contact name is required.");
      return;
    }
    if (!investorId) { setStepError("Investor not saved yet."); return; }
    setSaving(true);
    setStepError(null);
    try {
      await persistContact(contactForm, investorId);
      await loadInvestorDetails(investorId);
      setContactForm(blankContactForm);
    } catch {
      setStepError(contactForm.recordId ? "Failed to update contact record." : "Failed to add contact record.");
    } finally {
      setSaving(false);
    }
  };

  const editContact = (item: ContactForm) => {
    setStepError(null);
    setContactForm({ ...item });
  };

  const deleteContact = async (recordId: number | null) => {
    if (!recordId || !investorId) return;
    if (!window.confirm("Delete this contact record?")) return;
    setSaving(true);
    setStepError(null);
    try {
      await api.delete(`/investor/investor-contacts/${recordId}`);
      await loadInvestorDetails(investorId);
      if (contactForm.recordId === recordId) {
        setContactForm(blankContactForm);
      }
    } catch {
      setStepError("Failed to delete contact record.");
    } finally {
      setSaving(false);
    }
  };

  const submitApplication = async () => {
    if (!investorId) {
      setStepError("Investor profile is not saved yet. Please save personal information first.");
      return;
    }

    if (needsFormSubmission(idForm, blankIdForm) && (!idForm.idTypeId || !trimFormValue(idForm.idNumber))) {
      setStepError("Identification is incomplete. Please provide ID type and ID number before submitting.");
      return;
    }

    if (needsFormSubmission(bankForm, blankBankForm) && (!bankForm.bankName || !bankForm.accountNumber || !bankForm.accountName)) {
      setStepError("Bank account details are incomplete. Please complete them before submitting.");
      return;
    }

    if (needsFormSubmission(nomineeForm, blankNomineeForm) && (!nomineeForm.fullName || !nomineeForm.allocationPercent)) {
      setStepError("Nominee details are incomplete. Please provide name and allocation before submitting.");
      return;
    }

    if (needsFormSubmission(contactForm, blankContactForm) && !contactForm.contactName) {
      setStepError("Contact details are incomplete. Please provide a contact name before submitting.");
      return;
    }

    setSaving(true);
    setRefreshing(true);
    setStepError(null);

    try {
      if (needsFormSubmission(idForm, blankIdForm)) {
        const savedIdentification = await persistIdentification(idForm, investorId);
        if (savedIdentification?.id) {
          setIdForm((current) => ({
            ...current,
            recordId: savedIdentification.id ?? current.recordId,
            idNumber: trimFormValue(current.idNumber),
          }));
        }
      }

      if (needsFormSubmission(bankForm, blankBankForm)) {
        await persistBankAccount(bankForm, investorId);
      }

      if (needsFormSubmission(nomineeForm, blankNomineeForm)) {
        await persistNominee(nomineeForm, investorId);
      }

      if (needsFormSubmission(contactForm, blankContactForm)) {
        await persistContact(contactForm, investorId);
      }

      const readiness = await api.get<ReadinessChecklist>("/investor/onboarding/readiness");
      const blockingMissingItems = (readiness.data.missingItems ?? []).filter((item) => item !== "APPROVAL");

      await refreshStatus();

      setIdForm(blankIdForm);
      setBankForm(blankBankForm);
      setNomineeForm(blankNomineeForm);
      setContactForm(blankContactForm);

      if (blockingMissingItems.length > 0) {
        setStepError(`Submission saved, but onboarding is still incomplete. Missing: ${blockingMissingItems.join(", ")}.`);
      }
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setStepError(msg || "Failed to submit application. Please try again.");
    } finally {
      setSaving(false);
      setRefreshing(false);
    }
  };

  // ── Step navigation ───────────────────────────────────────────────────────
  const goNext = async () => {
    setStepError(null);
    if (step === 1) {
      await submitPersonal();
      return;
    }
    if (step === 6) {
      await submitApplication();
      return;
    }
    setStep((s) => Math.min(6, s + 1));
  };

  const goBack = () => {
    setStepError(null);
    setStep((s) => Math.max(1, s - 1));
  };

  // ── Render helpers ────────────────────────────────────────────────────────
  const pf = <K extends keyof PersonalForm>(k: K, val: PersonalForm[K]) =>
    setPersonal((p) => ({ ...p, [k]: val }));

  const reviewIds = collectReviewItems(addedIds, idForm, blankIdForm);
  const reviewBanks = collectReviewItems(addedBanks, bankForm, blankBankForm);
  const reviewNominees = collectReviewItems(addedNominees, nomineeForm, blankNomineeForm);
  const reviewContacts = collectReviewItems(addedContacts, contactForm, blankContactForm);

  // ─────────────────────────────────────────────────────────────────────────
  // Loading state
  // ─────────────────────────────────────────────────────────────────────────

  if (!initDone || onboardingLoading) {
    return (
      <div className="inv-center-fill">
        <div className="inv-spinner" />
        <p className="inv-loading-text">Preparing your investor portal…</p>
      </div>
    );
  }

  // Show error if onboarding status or lookups failed to load
  if (!status || investorTypes.length === 0) {
    return (
      <div className="inv-center-fill">
        <FiAlertCircle size={32} color="#e74c3c" />
        <p className="inv-loading-text">Failed to load onboarding dashboard. Please refresh or contact support.</p>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Only show Approved or Pending Approval if ALL onboarding steps are complete
  // Otherwise, continue showing the onboarding wizard
  const allStepsComplete = !status?.requiresOnboarding && !kycLoading && kycProgress?.completed;

  if (allStepsComplete && !status?.pendingApproval) {
    return <ApprovedView investor={status.investor} user={user} />;
  }

  if (allStepsComplete && status?.pendingApproval) {
    return (
      <PendingView
        investor={status.investor}
        user={user}
        onRefresh={refreshStatus}
        refreshing={refreshing}
        kycProgress={kycProgress}
        kycLoading={kycLoading}
      />
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Onboarding wizard
  // ─────────────────────────────────────────────────────────────────────────
  const corp = isCorporate();
  const onboardingDocumentsPath = investorId
    ? `/main-app/investor_management/investor-documents?investorId=${investorId}`
    : "/main-app/investor_management/investor-documents";

  return (
    <div className="inv-wizard-shell">
      {/* ── Header ── */}
      <div className="inv-wizard-hero">
        <p>
          Set up your investor account to start investing. Your information is secured and encrypted.
        </p>
        <div className="inv-wizard-hero-badge">
          <FiShield size={28} />
          <span>KYC Compliant</span>
        </div>
      </div>

      {/* ── Step progress bar ── */}
      <div className="inv-stepper">
        {WIZARD_STEPS.map((s, i) => {
          const n = i + 1;
          const done = step > n;
          const active = step === n;
          const Icon = s.icon;
          return (
            <div key={n} className={`inv-step ${done ? "done" : ""} ${active ? "active" : ""}`}>
              <div className="inv-step-circle">
                {done ? <FiCheckCircle size={16} /> : <Icon size={16} />}
              </div>
              <span className="inv-step-label">{s.label}</span>
              {i < WIZARD_STEPS.length - 1 && <div className={`inv-step-line ${done ? "done" : ""}`} />}
            </div>
          );
        })}
      </div>

      {/* ── Step body ── */}
      <div className="inv-wizard-body">
        {investorId && (
          <KycCompletionLine
            progress={kycProgress}
            loading={kycLoading}
            documentsPath={onboardingDocumentsPath}
          />
        )}

        {/* ── Error banner ── */}
        {stepError && (
          <div className="inv-alert-error">
            <FiAlertCircle size={16} />
            <span>{stepError}</span>
          </div>
        )}

        {/* ── STEP 1: Personal Info ── */}
        {step === 1 && (
          <div className="inv-step-card">
            <h2 className="inv-step-heading">
              <FiUser className="inv-step-icon-heading" /> Personal Information
            </h2>

            <div className="inv-field-row">
              <div className="inv-field">
                <label className="inv-label">Investor Type <span className="inv-required">*</span></label>
                <select className="inv-select" value={personal.investorTypeId}
                  onChange={(e) => pf("investorTypeId", e.target.value)}>
                  <option value="">— Select Type —</option>
                  {investorTypes.map((t) => (
                    <option key={t.id} value={t.id}>{t.investorTypeName}</option>
                  ))}
                </select>
              </div>
            </div>

            {!corp && (
              <div className="inv-field-row three">
                <div className="inv-field">
                  <label className="inv-label">First Name <span className="inv-required">*</span></label>
                  <input className="inv-input" placeholder="First name" value={personal.firstName}
                    onChange={(e) => pf("firstName", e.target.value)} />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Middle Name</label>
                  <input className="inv-input" placeholder="Middle name" value={personal.middleName}
                    onChange={(e) => pf("middleName", e.target.value)} />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Last Name</label>
                  <input className="inv-input" placeholder="Last name" value={personal.lastName}
                    onChange={(e) => pf("lastName", e.target.value)} />
                </div>
              </div>
            )}

            {corp && (
              <div className="inv-field-row">
                <div className="inv-field">
                  <label className="inv-label">Company Name <span className="inv-required">*</span></label>
                  <input className="inv-input" placeholder="Legal company name" value={personal.companyName}
                    onChange={(e) => pf("companyName", e.target.value)} />
                </div>
              </div>
            )}

            <div className="inv-field-row">
              {!corp && (
                <div className="inv-field">
                  <label className="inv-label">Gender</label>
                  <select className="inv-select" value={personal.gender}
                    onChange={(e) => pf("gender", e.target.value)}>
                    <option value="">— Select —</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              )}
              <div className="inv-field">
                <label className="inv-label">{corp ? "Date of Incorporation" : "Date of Birth"}</label>
                <input className="inv-input" type="date"
                  value={corp ? personal.dateOfIncorporation : personal.dateOfBirth}
                  onChange={(e) => corp ? pf("dateOfIncorporation", e.target.value) : pf("dateOfBirth", e.target.value)} />
              </div>
            </div>

            <div className="inv-field-row">
              <div className="inv-field">
                <label className="inv-label">Country of Residence</label>
                <select className="inv-select" value={personal.countryOfResidenceId}
                  onChange={(e) => pf("countryOfResidenceId", e.target.value)}>
                  <option value="">— Select Country —</option>
                  {countries.map((c) => (
                    <option key={c.id} value={c.id}>{c.countryName}</option>
                  ))}
                </select>
              </div>
              {!corp && (
                <div className="inv-field">
                  <label className="inv-label">Nationality</label>
                  <select className="inv-select" value={personal.nationalityId}
                    onChange={(e) => pf("nationalityId", e.target.value)}>
                    <option value="">— Select Country —</option>
                    {countries.map((c) => (
                      <option key={c.id} value={c.id}>{c.countryName}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="inv-field-row">
              <div className="inv-field">
                <label className="inv-label">Mobile Number <span className="inv-required">*</span></label>
                <input className="inv-input" placeholder="+255 712 345 678" value={personal.mobileNumber}
                  onChange={(e) => pf("mobileNumber", e.target.value)} />
              </div>
              <div className="inv-field">
                <label className="inv-label">Email</label>
                <input className="inv-input" type="email" placeholder="you@example.com" value={personal.email}
                  onChange={(e) => pf("email", e.target.value)} />
              </div>
            </div>

            <div className="inv-field-row">
              <div className="inv-field full">
                <label className="inv-label">Physical Address</label>
                <input className="inv-input" placeholder="Street, building, plot no." value={personal.physicalAddress}
                  onChange={(e) => pf("physicalAddress", e.target.value)} />
              </div>
            </div>

            <div className="inv-field-row three">
              <div className="inv-field">
                <label className="inv-label">City</label>
                <input className="inv-input" placeholder="City" value={personal.city}
                  onChange={(e) => pf("city", e.target.value)} />
              </div>
              <div className="inv-field">
                <label className="inv-label">Postal Code</label>
                <input className="inv-input" placeholder="Postal code" value={personal.postalCode}
                  onChange={(e) => pf("postalCode", e.target.value)} />
              </div>
              <div className="inv-field">
                <label className="inv-label">Tax ID No.</label>
                <input className="inv-input" placeholder="TIN / TRN" value={personal.taxIdentificationNo}
                  onChange={(e) => pf("taxIdentificationNo", e.target.value)} />
              </div>
            </div>

            {!corp && (
              <div className="inv-field-row">
                <div className="inv-field">
                  <label className="inv-label">Occupation</label>
                  <input className="inv-input" placeholder="Occupation / profession" value={personal.occupation}
                    onChange={(e) => pf("occupation", e.target.value)} />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Employer Name</label>
                  <input className="inv-input" placeholder="Company / organization" value={personal.employerName}
                    onChange={(e) => pf("employerName", e.target.value)} />
                </div>
              </div>
            )}

            <div className="inv-field-row">
              <div className="inv-field">
                <label className="inv-label">Source of Funds</label>
                <input className="inv-input" placeholder="e.g. Salary, Business, Inheritance" value={personal.sourceOfFunds}
                  onChange={(e) => pf("sourceOfFunds", e.target.value)} />
              </div>
            </div>

            <div className="inv-field-row">
              <label className="inv-toggle-label">
                <input type="checkbox" checked={personal.isPep} onChange={(e) => pf("isPep", e.target.checked)} />
                <span>Politically Exposed Person (PEP)</span>
              </label>
              <label className="inv-toggle-label">
                <input type="checkbox" checked={personal.isSanctioned} onChange={(e) => pf("isSanctioned", e.target.checked)} />
                <span>Sanctioned Individual / Entity</span>
              </label>
            </div>
          </div>
        )}

        {/* ── STEP 2: Identification ── */}
        {step === 2 && (
          <div className="inv-step-card">
            <h2 className="inv-step-heading">
              <FiCreditCard className="inv-step-icon-heading" /> Identification Documents
            </h2>
            <p className="inv-step-description">
              Add one or more identification documents (passport, national ID, etc.). You can skip if none are available now.
            </p>

            {addedIds.length > 0 && (
              <div className="inv-chip-list">
                {addedIds.map((item, i) => {
                  const typeName = idTypes.find((t) => t.id === Number(item.idTypeId))?.idTypeName ?? item.idTypeId;
                  return (
                    <div key={item.recordId ?? i} className="inv-chip">
                      <FiCheckCircle size={14} />
                      <span>{typeName}: {item.idNumber}</span>
                      <button type="button" className="inv-chip-action" onClick={() => editIdentification(item)}>
                        <FiEdit2 size={12} />
                      </button>
                      <button type="button" className="inv-chip-remove" onClick={() => void deleteIdentification(item.recordId)}>
                        <FiTrash2 size={12} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="inv-sub-card">
              <h3 className="inv-sub-card-title"><FiPlus size={14} /> Add Identification</h3>
              {addedIds.length > 0 && (
                <div className="inv-sub-card-actions">
                  <p className="inv-sub-card-note">
                    {idForm.recordId
                      ? "You are editing a saved identification record."
                      : "A saved identification has been loaded into the form. Clear it to add another one."}
                  </p>
                  <button type="button" className="inv-sub-card-reset" onClick={() => setIdForm(blankIdForm)}>
                    {idForm.recordId ? "Cancel editing" : "Start blank form"}
                  </button>
                </div>
              )}
              <div className="inv-field-row">
                <div className="inv-field">
                  <label className="inv-label">ID Type <span className="inv-required">*</span></label>
                  <select className="inv-select" value={idForm.idTypeId}
                    onChange={(e) => setIdForm((f) => ({ ...f, idTypeId: e.target.value }))}>
                    <option value="">— Select Type —</option>
                    {idTypes.map((t) => (
                      <option key={t.id} value={t.id}>{t.idTypeName}</option>
                    ))}
                  </select>
                </div>
                <div className="inv-field">
                  <label className="inv-label">ID Number <span className="inv-required">*</span></label>
                  <input className="inv-input" placeholder="ID / Passport number" value={idForm.idNumber}
                    onChange={(e) => setIdForm((f) => ({ ...f, idNumber: e.target.value }))} />
                </div>
              </div>
              <div className="inv-field-row three">
                <div className="inv-field">
                  <label className="inv-label">Issue Date</label>
                  <input className="inv-input" type="date" value={idForm.issueDate}
                    onChange={(e) => setIdForm((f) => ({ ...f, issueDate: e.target.value }))} />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Expiry Date</label>
                  <input className="inv-input" type="date" value={idForm.expiryDate}
                    onChange={(e) => setIdForm((f) => ({ ...f, expiryDate: e.target.value }))} />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Issue Country</label>
                  <select className="inv-select" value={idForm.issueCountryId}
                    onChange={(e) => setIdForm((f) => ({ ...f, issueCountryId: e.target.value }))}>
                    <option value="">— Select —</option>
                    {countries.map((c) => (
                      <option key={c.id} value={c.id}>{c.countryName}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="inv-field-row">
                <label className="inv-toggle-label">
                  <input type="checkbox" checked={idForm.isPrimary}
                    onChange={(e) => setIdForm((f) => ({ ...f, isPrimary: e.target.checked }))} />
                  <span>Primary Identification</span>
                </label>
              </div>
              <button className="inv-add-btn" onClick={() => void addIdentification()} disabled={saving}>
                {idForm.recordId ? <FiCheckCircle size={14} /> : <FiPlus size={14} />} {saving ? "Saving…" : idForm.recordId ? "Save Changes" : "Add Identification"}
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 3: Bank Account ── */}
        {step === 3 && (
          <div className="inv-step-card">
            <h2 className="inv-step-heading">
              <FiHome className="inv-step-icon-heading" /> Bank Account Details
            </h2>
            <p className="inv-step-description">
              Add your bank account(s) for subscription and redemption payments.
            </p>

            {addedBanks.length > 0 && (
              <div className="inv-chip-list">
                {addedBanks.map((item, i) => (
                  <div key={item.recordId ?? i} className="inv-chip">
                    <FiCheckCircle size={14} />
                    <span>{item.bankName} — {item.accountNumber}</span>
                    <button type="button" className="inv-chip-action" onClick={() => editBankAccount(item)}>
                      <FiEdit2 size={12} />
                    </button>
                    <button type="button" className="inv-chip-remove" onClick={() => void deleteBankAccount(item.recordId)}>
                      <FiTrash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="inv-sub-card">
              <h3 className="inv-sub-card-title"><FiPlus size={14} /> Add Bank Account</h3>
              {addedBanks.length > 0 && (
                <div className="inv-sub-card-actions">
                  <p className="inv-sub-card-note">
                    {bankForm.recordId
                      ? "You are editing a saved bank account."
                      : "A saved bank account has been loaded into the form. Clear it to add another one."}
                  </p>
                  <button type="button" className="inv-sub-card-reset" onClick={() => setBankForm(blankBankForm)}>
                    {bankForm.recordId ? "Cancel editing" : "Start blank form"}
                  </button>
                </div>
              )}
              <div className="inv-field-row">
                <div className="inv-field">
                  <label className="inv-label">Bank Name <span className="inv-required">*</span></label>
                  <input className="inv-input" placeholder="e.g. CRDB Bank" value={bankForm.bankName}
                    onChange={(e) => setBankForm((f) => ({ ...f, bankName: e.target.value }))} />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Branch Name</label>
                  <input className="inv-input" placeholder="Branch" value={bankForm.branchName}
                    onChange={(e) => setBankForm((f) => ({ ...f, branchName: e.target.value }))} />
                </div>
              </div>
              <div className="inv-field-row">
                <div className="inv-field">
                  <label className="inv-label">Account Name <span className="inv-required">*</span></label>
                  <input className="inv-input" placeholder="Name on account" value={bankForm.accountName}
                    onChange={(e) => setBankForm((f) => ({ ...f, accountName: e.target.value }))} />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Account Number <span className="inv-required">*</span></label>
                  <input className="inv-input" placeholder="Account number" value={bankForm.accountNumber}
                    onChange={(e) => setBankForm((f) => ({ ...f, accountNumber: e.target.value }))} />
                </div>
              </div>
              <div className="inv-field-row three">
                <div className="inv-field">
                  <label className="inv-label">Currency</label>
                  <select className="inv-select" value={bankForm.currencyId}
                    onChange={(e) => setBankForm((f) => ({ ...f, currencyId: e.target.value }))}>
                    <option value="">— Select —</option>
                    {currencies.map((c) => (
                      <option key={c.id} value={c.id}>{c.currencyCode}{c.currencyName ? ` – ${c.currencyName}` : ""}</option>
                    ))}
                  </select>
                </div>
                <div className="inv-field">
                  <label className="inv-label">SWIFT / BIC</label>
                  <input className="inv-input" placeholder="SWIFT code" value={bankForm.swiftCode}
                    onChange={(e) => setBankForm((f) => ({ ...f, swiftCode: e.target.value }))} />
                </div>
                <div className="inv-field">
                  <label className="inv-label">IBAN</label>
                  <input className="inv-input" placeholder="IBAN" value={bankForm.iban}
                    onChange={(e) => setBankForm((f) => ({ ...f, iban: e.target.value }))} />
                </div>
              </div>
              <div className="inv-field-row">
                <label className="inv-toggle-label">
                  <input type="checkbox" checked={bankForm.isPrimary}
                    onChange={(e) => setBankForm((f) => ({ ...f, isPrimary: e.target.checked }))} />
                  <span>Set as Primary Account</span>
                </label>
              </div>
              <button className="inv-add-btn" onClick={() => void addBankAccount()} disabled={saving}>
                {bankForm.recordId ? <FiCheckCircle size={14} /> : <FiPlus size={14} />} {saving ? "Saving…" : bankForm.recordId ? "Save Changes" : "Add Bank Account"}
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 4: Nominees ── */}
        {step === 4 && (
          <div className="inv-step-card">
            <h2 className="inv-step-heading">
              <FiUsers className="inv-step-icon-heading" /> Nominees
            </h2>
            <p className="inv-step-description">
              Designate beneficiaries who will inherit your investment in case of death. Allocations must total 100%.
            </p>

            {addedNominees.length > 0 && (
              <div className="inv-chip-list">
                {addedNominees.map((item, i) => (
                  <div key={item.recordId ?? i} className="inv-chip">
                    <FiCheckCircle size={14} />
                    <span>{item.fullName} ({item.allocationPercent}%)</span>
                    <button type="button" className="inv-chip-action" onClick={() => editNominee(item)}>
                      <FiEdit2 size={12} />
                    </button>
                    <button type="button" className="inv-chip-remove" onClick={() => void deleteNominee(item.recordId)}>
                      <FiTrash2 size={12} />
                    </button>
                  </div>
                ))}
                <div className="inv-chip inv-chip-total">
                  Total: {addedNominees.reduce((s, n) => s + Number(n.allocationPercent || 0), 0)}%
                </div>
              </div>
            )}

            <div className="inv-sub-card">
              <h3 className="inv-sub-card-title"><FiPlus size={14} /> Add Nominee</h3>
              {addedNominees.length > 0 && (
                <div className="inv-sub-card-actions">
                  <p className="inv-sub-card-note">
                    {nomineeForm.recordId
                      ? "You are editing a saved nominee."
                      : "A saved nominee has been loaded into the form. Clear it to add another one."}
                  </p>
                  <button type="button" className="inv-sub-card-reset" onClick={() => setNomineeForm(blankNomineeForm)}>
                    {nomineeForm.recordId ? "Cancel editing" : "Start blank form"}
                  </button>
                </div>
              )}
              <div className="inv-field-row">
                <div className="inv-field">
                  <label className="inv-label">Full Name <span className="inv-required">*</span></label>
                  <input className="inv-input" placeholder="Nominee's full name" value={nomineeForm.fullName}
                    onChange={(e) => setNomineeForm((f) => ({ ...f, fullName: e.target.value }))} />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Relationship</label>
                  <input className="inv-input" placeholder="e.g. Spouse, Child, Parent" value={nomineeForm.relationship}
                    onChange={(e) => setNomineeForm((f) => ({ ...f, relationship: e.target.value }))} />
                </div>
              </div>
              <div className="inv-field-row three">
                <div className="inv-field">
                  <label className="inv-label">Allocation % <span className="inv-required">*</span></label>
                  <input className="inv-input" type="number" min="1" max="100" placeholder="e.g. 50" value={nomineeForm.allocationPercent}
                    onChange={(e) => setNomineeForm((f) => ({ ...f, allocationPercent: e.target.value }))} />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Phone Number</label>
                  <input className="inv-input" placeholder="Phone" value={nomineeForm.phoneNumber}
                    onChange={(e) => setNomineeForm((f) => ({ ...f, phoneNumber: e.target.value }))} />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Email</label>
                  <input className="inv-input" type="email" placeholder="Email" value={nomineeForm.email}
                    onChange={(e) => setNomineeForm((f) => ({ ...f, email: e.target.value }))} />
                </div>
              </div>
              <button className="inv-add-btn" onClick={() => void addNominee()} disabled={saving}>
                {nomineeForm.recordId ? <FiCheckCircle size={14} /> : <FiPlus size={14} />} {saving ? "Saving…" : nomineeForm.recordId ? "Save Changes" : "Add Nominee"}
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 5: Contacts ── */}
        {step === 5 && (
          <div className="inv-step-card">
            <h2 className="inv-step-heading">
              <FiPhone className="inv-step-icon-heading" /> Contact Persons
            </h2>
            <p className="inv-step-description">
              Add emergency contacts or authorised persons who can be reached on your behalf.
            </p>

            {addedContacts.length > 0 && (
              <div className="inv-chip-list">
                {addedContacts.map((item, i) => (
                  <div key={item.recordId ?? i} className="inv-chip">
                    <FiCheckCircle size={14} />
                    <span>{item.contactName}{item.designation ? ` (${item.designation})` : ""}</span>
                    <button type="button" className="inv-chip-action" onClick={() => editContact(item)}>
                      <FiEdit2 size={12} />
                    </button>
                    <button type="button" className="inv-chip-remove" onClick={() => void deleteContact(item.recordId)}>
                      <FiTrash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="inv-sub-card">
              <h3 className="inv-sub-card-title"><FiPlus size={14} /> Add Contact</h3>
              {addedContacts.length > 0 && (
                <div className="inv-sub-card-actions">
                  <p className="inv-sub-card-note">
                    {contactForm.recordId
                      ? "You are editing a saved contact."
                      : "A saved contact has been loaded into the form. Clear it to add another one."}
                  </p>
                  <button type="button" className="inv-sub-card-reset" onClick={() => setContactForm(blankContactForm)}>
                    {contactForm.recordId ? "Cancel editing" : "Start blank form"}
                  </button>
                </div>
              )}
              <div className="inv-field-row">
                <div className="inv-field">
                  <label className="inv-label">Contact Name <span className="inv-required">*</span></label>
                  <input className="inv-input" placeholder="Full name" value={contactForm.contactName}
                    onChange={(e) => setContactForm((f) => ({ ...f, contactName: e.target.value }))} />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Designation / Role</label>
                  <input className="inv-input" placeholder="e.g. Financial Advisor" value={contactForm.designation}
                    onChange={(e) => setContactForm((f) => ({ ...f, designation: e.target.value }))} />
                </div>
              </div>
              <div className="inv-field-row">
                <div className="inv-field">
                  <label className="inv-label">Phone Number</label>
                  <input className="inv-input" placeholder="Phone" value={contactForm.phoneNumber}
                    onChange={(e) => setContactForm((f) => ({ ...f, phoneNumber: e.target.value }))} />
                </div>
                <div className="inv-field">
                  <label className="inv-label">Email</label>
                  <input className="inv-input" type="email" placeholder="Email" value={contactForm.email}
                    onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))} />
                </div>
              </div>
              <div className="inv-field-row">
                <label className="inv-toggle-label">
                  <input type="checkbox" checked={contactForm.isPrimary}
                    onChange={(e) => setContactForm((f) => ({ ...f, isPrimary: e.target.checked }))} />
                  <span>Primary Contact</span>
                </label>
              </div>
              <button className="inv-add-btn" onClick={() => void addContact()} disabled={saving}>
                {contactForm.recordId ? <FiCheckCircle size={14} /> : <FiPlus size={14} />} {saving ? "Saving…" : contactForm.recordId ? "Save Changes" : "Add Contact"}
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 6: Review ── */}
        {step === 6 && (
          <div className="inv-step-card">
            <h2 className="inv-step-heading">
              <FiList className="inv-step-icon-heading" /> Review &amp; Submit
            </h2>
            <p className="inv-step-description">
              Review your information before submitting for approval. Our team will review your application within 1–3 business days.
            </p>

            {kycProgress && !kycProgress.completed && (
              <div className="inv-kyc-review-warning">
                <FiAlertCircle size={16} />
                <span>
                  Approval requires all mandatory KYC documents. Upload the remaining required documents before approval.
                </span>
                <Link to={onboardingDocumentsPath}>Upload now</Link>
              </div>
            )}

            <div className="inv-review-grid">
              <ReviewSection title="Personal Information" icon={<FiUser />}>
                <ReviewRow label="Investor Type" value={investorTypes.find((t) => t.id === Number(personal.investorTypeId))?.investorTypeName} />
                {corp
                  ? <ReviewRow label="Company Name" value={personal.companyName} />
                  : <>
                    <ReviewRow label="Full Name" value={`${personal.firstName} ${personal.middleName} ${personal.lastName}`.replace(/\s+/g, " ").trim()} />
                    <ReviewRow label="Gender" value={personal.gender} />
                    <ReviewRow label="Date of Birth" value={personal.dateOfBirth} />
                  </>
                }
                <ReviewRow label="Mobile" value={personal.mobileNumber} />
                <ReviewRow label="Email" value={personal.email} />
                <ReviewRow label="Country of Residence" value={countries.find((c) => c.id === Number(personal.countryOfResidenceId))?.countryName} />
                <ReviewRow label="City" value={personal.city} />
                <ReviewRow label="Source of Funds" value={personal.sourceOfFunds} />
              </ReviewSection>

              <ReviewSection title="Identifications" icon={<FiCreditCard />}>
                {reviewIds.length === 0
                  ? <span className="inv-review-empty">No identification added</span>
                  : reviewIds.map((item, i) => (
                    <ReviewRow key={i} label={idTypes.find((t) => t.id === Number(item.idTypeId))?.idTypeName ?? "ID"} value={item.idNumber} />
                  ))
                }
              </ReviewSection>

              <ReviewSection title="Bank Accounts" icon={<FiHome />}>
                {reviewBanks.length === 0
                  ? <span className="inv-review-empty">No bank account added</span>
                  : reviewBanks.map((item, i) => (
                    <ReviewRow key={i} label={item.bankName} value={item.accountNumber} />
                  ))
                }
              </ReviewSection>

              <ReviewSection title="Nominees" icon={<FiUsers />}>
                {reviewNominees.length === 0
                  ? <span className="inv-review-empty">No nominees added</span>
                  : reviewNominees.map((item, i) => (
                    <ReviewRow key={i} label={item.fullName} value={`${item.allocationPercent}% – ${item.relationship || "—"}`} />
                  ))
                }
              </ReviewSection>

              <ReviewSection title="Contacts" icon={<FiPhone />}>
                {reviewContacts.length === 0
                  ? <span className="inv-review-empty">No contacts added</span>
                  : reviewContacts.map((item, i) => (
                    <ReviewRow key={i} label={item.contactName} value={item.designation || item.phoneNumber || "—"} />
                  ))
                }
              </ReviewSection>
            </div>

            <div className="inv-review-consent">
              <FiShield size={16} />
              <p>
                By submitting this application, I confirm that all information provided is accurate and truthful.
                I consent to the processing of my personal data for investor onboarding purposes.
              </p>
            </div>
          </div>
        )}

        {/* ── Navigation ── */}
        <div className="inv-nav-bar">
          {step > 1 && (
            <button className="inv-btn-back" onClick={goBack} disabled={saving}>
              <FiChevronLeft size={16} /> Back
            </button>
          )}
          {step < 6 && (
            <button className="inv-btn-next" onClick={() => void goNext()} disabled={saving}>
              {saving ? "Saving…" : step === 1 ? "Save & Continue" : "Continue"}
              <FiChevronRight size={16} />
            </button>
          )}
          {step === 6 && (
            <button className="inv-btn-submit" onClick={() => void goNext()} disabled={saving || refreshing}>
              {saving || refreshing ? "Submitting…" : "Submit Application"}
              <FiArrowRight size={16} />
            </button>
          )}
          {step > 1 && step < 6 && (
            <button className="inv-btn-skip" onClick={() => setStep((s) => s + 1)}>
              Skip this step
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Review Helpers ───────────────────────────────────────────────────────────
function ReviewSection({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="inv-review-section">
      <h3 className="inv-review-section-title">
        {icon} {title}
      </h3>
      <div className="inv-review-rows">{children}</div>
    </div>
  );
}

function ReviewRow({ label, value }: { label?: string; value?: string | null | undefined }) {
  if (!value) return null;
  return (
    <div className="inv-review-row">
      <span className="inv-review-label">{label}</span>
      <span className="inv-review-value">{value}</span>
    </div>
  );
}

// ─── Pending View ─────────────────────────────────────────────────────────────
interface ViewProps {
  investor: OnboardingStatus["investor"];
  user: { fullName?: string | null } | null | undefined;
}

function KycCompletionLine({
  progress,
  loading,
  documentsPath,
}: {
  progress: KycProgress | null;
  loading: boolean;
  documentsPath: string;
}) {
  const completion = Math.max(0, Math.min(100, progress?.completionPercent ?? 0));

  return (
    <div className="inv-kyc-line">
      <div className="inv-kyc-line-head">
        <div>
          <h3>KYC Document Completion</h3>
          <p>
            {loading
              ? "Checking your mandatory KYC documents..."
              : progress
                ? `${progress.submittedMandatory}/${progress.requiredMandatory} mandatory documents submitted`
                : "KYC progress will appear after your profile is created."}
          </p>
        </div>
        <span className={`inv-kyc-badge ${progress?.completed ? "done" : "pending"}`}>
          {loading ? "..." : `${completion}%`}
        </span>
      </div>
      <div className="inv-kyc-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={completion}>
        <span style={{ width: `${completion}%` }} />
      </div>
      {progress && !progress.completed && (
        <Link className="inv-kyc-upload-link" to={documentsPath}>
          Upload missing documents
        </Link>
      )}
    </div>
  );
}

function PendingView({
  investor,
  user,
  onRefresh,
  refreshing,
  kycProgress,
  kycLoading,
}: ViewProps & { onRefresh: () => void; refreshing: boolean; kycProgress: KycProgress | null; kycLoading: boolean }) {
  const name = user?.fullName ?? investor?.displayName ?? "Investor";
  const investorDocumentsPath = investor?.id
    ? `/main-app/investor_management/investor-documents?investorId=${investor.id}`
    : "/main-app/investor_management/investor-documents";
  const submittedAt = investor?.createdAt
    ? new Date(investor.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "recently";

  return (
    <div className="inv-state-shell">
      {/* Hero */}
      <div className="inv-pending-hero">
        <div className="inv-pending-orbit inv-pending-orbit-1" />
        <div className="inv-pending-orbit inv-pending-orbit-2" />
        <div className="inv-state-hero-text">
          <span className="inv-state-kicker">Application Submitted</span>
          <h1>Welcome, {name.split(" ")[0]}!</h1>
          <p>
            Your investor application has been received and is currently under review by our compliance team.
            We'll notify you once a decision is made.
          </p>
        </div>
        <div className="inv-pending-icon-wrap">
          <FiClock size={54} />
        </div>
      </div>

      {/* Status card */}
      <div className="inv-pending-status-card">
        <KycCompletionLine progress={kycProgress} loading={kycLoading} documentsPath={investorDocumentsPath} />

        <div className="inv-timeline">
          <TimelineStep done label="Registration" sub="Email verified" />
          <TimelineStep done label="Profile Submitted" sub={`Submitted on ${submittedAt}`} />
          <TimelineStep active label="Under Review" sub="Our team is reviewing your application" />
          <TimelineStep label="Approved" sub="You'll be notified by email" />
        </div>

        <div className="inv-pending-meta">
          {investor?.investorCode && (
            <div className="inv-pending-meta-item">
              <span className="inv-meta-label">Application ID</span>
              <span className="inv-meta-value inv-meta-code">{investor.investorCode}</span>
            </div>
          )}
          <div className="inv-pending-meta-item">
            <span className="inv-meta-label">Status</span>
            <span className="inv-badge inv-badge-amber">
              <FiClock size={12} /> Pending Review
            </span>
          </div>
          <div className="inv-pending-meta-item">
            <span className="inv-meta-label">Expected Time</span>
            <span className="inv-meta-value">1–3 Business Days</span>
          </div>
        </div>

        <button className="inv-refresh-btn" onClick={onRefresh} disabled={refreshing}>
          <FiRefreshCw size={14} className={refreshing ? "inv-spin" : ""} />
          {refreshing ? "Checking status…" : "Check Approval Status"}
        </button>
      </div>

      {/* Info cards */}
      <div className="inv-info-cards">
        <Link className="inv-info-card inv-info-card-action" to="/main-app/profile">
          <FiShield size={22} className="inv-info-icon" />
          <h3>Review Submitted Profile</h3>
          <p>Open your account profile to review the details currently under compliance assessment.</p>
        </Link>
        <button className="inv-info-card inv-info-card-action inv-info-card-button" onClick={onRefresh} disabled={refreshing}>
          <FiClock size={22} className="inv-info-icon" />
          <h3>Check Approval Status</h3>
          <p>{refreshing ? "Refreshing your current approval state..." : "Request an immediate status refresh from the latest backend workflow."}</p>
        </button>
        <Link className="inv-info-card inv-info-card-action" to={investorDocumentsPath}>
          <FiList size={22} className="inv-info-icon" />
          <h3>Upload Supporting Documents</h3>
          <p>Open your document panel with your profile pre-filtered to provide any required KYC files.</p>
        </Link>
        <Link className="inv-info-card inv-info-card-action" to="/contacts">
          <FiPhone size={22} className="inv-info-icon" />
          <h3>Need Help?</h3>
          <p>Contact our support team if you have questions about your application status.</p>
        </Link>
      </div>
    </div>
  );
}

function TimelineStep({
  label,
  sub,
  done = false,
  active = false,
}: {
  label: string;
  sub: string;
  done?: boolean;
  active?: boolean;
}) {
  return (
    <div className={`inv-tl-step ${done ? "done" : ""} ${active ? "active" : ""}`}>
      <div className="inv-tl-dot">
        {done && <FiCheckCircle size={12} />}
        {active && <FiClock size={12} />}
      </div>
      <div className="inv-tl-text">
        <span className="inv-tl-label">{label}</span>
        <span className="inv-tl-sub">{sub}</span>
      </div>
    </div>
  );
}

// ─── Approved View ────────────────────────────────────────────────────────────
function ApprovedView({ investor, user }: ViewProps) {
  const name = user?.fullName ?? investor?.displayName ?? "Investor";
  const approvedDate = investor?.approvedAt
    ? new Date(investor.approvedAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";

  return (
    <div className="inv-state-shell">
      <div className="inv-approved-hero">
        <div className="inv-approved-glow" />
        <div className="inv-state-hero-text">
          <span className="inv-state-kicker">Account Active</span>
          <h1>Welcome back, {name.split(" ")[0]}!</h1>
          <p>
            Your investor account has been approved. You can now subscribe to funds, view your portfolio,
            and manage your investments.
          </p>
          {approvedDate && <p className="inv-approved-date">Approved on {approvedDate}</p>}
        </div>
        <div className="inv-approved-icon-wrap">
          <FiCheckCircle size={54} />
        </div>
      </div>

      <div className="inv-approved-meta">
        {investor?.investorCode && (
          <div className="inv-pending-meta-item">
            <span className="inv-meta-label">Investor Code</span>
            <span className="inv-meta-value inv-meta-code">{investor.investorCode}</span>
          </div>
        )}
        <div className="inv-pending-meta-item">
          <span className="inv-meta-label">Account Status</span>
          <span className="inv-badge inv-badge-teal">
            <FiCheckCircle size={12} /> Active & Approved
          </span>
        </div>
        {investor?.kycStatus?.statusName && (
          <div className="inv-pending-meta-item">
            <span className="inv-meta-label">KYC Status</span>
            <span className="inv-meta-value">{investor.kycStatus.statusName}</span>
          </div>
        )}
      </div>

      <div className="inv-info-cards">
        <Link className="inv-info-card inv-info-card-action" to="/main-app/transactions_management/subscriptions">
          <FiArrowRight size={22} className="inv-info-icon" />
          <h3>Subscribe to Funds</h3>
          <p>Browse available funds and make your first investment subscription.</p>
        </Link>
        <Link className="inv-info-card inv-info-card-action" to="/main-app/transactions_management/investment-portfolio">
          <FiList size={22} className="inv-info-icon" />
          <h3>View Portfolio</h3>
          <p>Track your holdings, unit balance, and investment performance.</p>
        </Link>
        <Link className="inv-info-card inv-info-card-action" to="/main-app/investor_management/investor-documents">
          <FiShield size={22} className="inv-info-icon" />
          <h3>Manage Documents</h3>
          <p>Upload supporting documents to complete your KYC requirements.</p>
        </Link>
      </div>
    </div>
  );
}
