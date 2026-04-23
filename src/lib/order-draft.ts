export type PatientOption = {
  id: string;
  fullName: string;
  birthDate: string;
  gender: "MALE" | "FEMALE";
  notes: string | null;
};

export type ClinicOption = {
  id: string;
  name: string;
  address: string;
  isDefault: boolean;
};

export type ToothSelection = {
  toothId: number;
  templateType: string;
};

export type OrderDraft = {
  patientMode: "existing" | "new";
  patientId: string;
  newPatient: {
    fullName: string;
    birthDate: string;
    gender: "MALE" | "FEMALE";
    notes: string;
  };
  clinicId: string;
  orderType: string;
  selectedTeeth: ToothSelection[];
  implantSystem: string;
  implantSku: string;
  surgeryDate: string;
  notes: string;
};

export type ExistingOrderFile = {
  id: string;
  originalName: string;
};

