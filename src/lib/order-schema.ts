import { z } from "zod";
import { orderTypes } from "@/lib/constants";

export const orderPayloadSchema = z.object({
  patientMode: z.enum(["existing", "new"]),
  patientId: z.string().uuid().optional(),
  newPatient: z.object({
    fullName: z.string().optional(),
    birthDate: z.string().optional(),
    gender: z.enum(["MALE", "FEMALE"]).optional(),
    notes: z.string().optional()
  }),
  clinicId: z.string().uuid(),
  orderType: z.preprocess(
    (value) => (typeof value === "string" && !value.trim() ? undefined : value),
    z.string().min(2).default(orderTypes[0] ?? "Навигационный шаблон")
  ),
  selectedTeeth: z
    .array(
      z.object({
        toothId: z.number().int().min(1).max(32),
        templateType: z.string().min(1)
      })
    )
    .min(1),
  implantSystem: z.string().min(1),
  implantSku: z.string().optional(),
  surgeryDate: z.string().optional(),
  notes: z.string().optional()
});

export type OrderPayload = z.infer<typeof orderPayloadSchema>;
