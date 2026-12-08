import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiClientError } from "../../../services/apiClient";
import {
  masterDataService,
  type MasterRecordItem,
  type VerificationStatus,
} from "../masterDataService";

const leadFormSchema = z
  .object({
    companyName: z.string().trim().min(1, "Company name is required"),
    contactName: z.string().trim().min(1, "Contact person is required"),
    designation: z.string().trim().optional(),
    phone: z.string().trim().optional(),
    email: z.string().trim().optional(),
    sector: z.string().trim().optional(),
    subSector: z.string().trim().optional(),
    city: z.string().trim().optional(),
    state: z.string().trim().optional(),
    dataSource: z.string().trim().optional(),
    verificationStatus: z.enum(["PENDING", "VERIFIED", "INCOMPLETE", "INVALID"]),
  })
  .refine((v) => Boolean(v.phone || v.email), {
    message: "Provide at least Phone or Email",
    path: ["phone"],
  });

type LeadFormValues = z.infer<typeof leadFormSchema>;

interface AddEditLeadModalProps {
  isOpen: boolean;
  editingRecord: MasterRecordItem | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function AddEditLeadModal({
  isOpen,
  editingRecord,
  onClose,
  onSaved,
}: AddEditLeadModalProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<LeadFormValues>({
    resolver: zodResolver(leadFormSchema),
    defaultValues: {
      companyName: "",
      contactName: "",
      designation: "",
      phone: "",
      email: "",
      sector: "",
      subSector: "",
      city: "",
      state: "",
      dataSource: "MANUAL",
      verificationStatus: "PENDING",
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    setServerError(null);
    if (editingRecord) {
      reset({
        companyName: editingRecord.companyName,
        contactName: editingRecord.contactName ?? "",
        designation: editingRecord.designation ?? "",
        phone: editingRecord.phone ?? "",
        email: editingRecord.email ?? "",
        sector: editingRecord.sector ?? "",
        subSector: editingRecord.subSector ?? "",
        city: editingRecord.city ?? "",
        state: editingRecord.state ?? "",
        dataSource: editingRecord.dataSource ?? "MANUAL",
        verificationStatus: editingRecord.verificationStatus,
      });
    } else {
      reset({
        companyName: "",
        contactName: "",
        designation: "",
        phone: "",
        email: "",
        sector: "",
        subSector: "",
        city: "",
        state: "",
        dataSource: "MANUAL",
        verificationStatus: "PENDING",
      });
    }
  }, [isOpen, editingRecord, reset]);

  if (!isOpen) return null;

  const onSubmit = async (values: LeadFormValues) => {
    setServerError(null);
    try {
      const payload = {
        ...values,
        designation: values.designation || null,
        phone: values.phone || null,
        email: values.email || null,
        sector: values.sector || null,
        subSector: values.subSector || null,
        city: values.city || null,
        state: values.state || null,
        dataSource: values.dataSource || null,
        verificationStatus: values.verificationStatus as VerificationStatus,
      };

      if (editingRecord) {
        await masterDataService.update(editingRecord.id, payload);
        onSaved(`Updated ${values.companyName}`);
      } else {
        await masterDataService.create(payload);
        onSaved(`Created lead ${values.companyName}`);
      }
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setServerError(err.message);
      } else {
        setServerError("Failed to save master record");
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-edit-lead-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 id="add-edit-lead-title" className="text-sm font-semibold text-slate-900">
              {editingRecord ? `Edit Record (${editingRecord.recordCode})` : "Add Lead"}
            </h2>
            <p className="text-xs text-slate-500">
              Persist company and contact details directly into Neon PostgreSQL.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-5" noValidate>
          {serverError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {serverError}
            </div>
          )}

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="lead-company" className="block text-xs font-medium text-slate-700">
                Company Name *
              </label>
              <input
                id="lead-company"
                {...register("companyName")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-aim-teal"
              />
              {errors.companyName && (
                <p className="mt-1 text-[11px] text-red-600">{errors.companyName.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="lead-contact" className="block text-xs font-medium text-slate-700">
                Contact Person *
              </label>
              <input
                id="lead-contact"
                {...register("contactName")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-aim-teal"
              />
              {errors.contactName && (
                <p className="mt-1 text-[11px] text-red-600">{errors.contactName.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="lead-designation" className="block text-xs font-medium text-slate-700">
                Designation
              </label>
              <input
                id="lead-designation"
                {...register("designation")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-aim-teal"
              />
            </div>

            <div>
              <label htmlFor="lead-phone" className="block text-xs font-medium text-slate-700">
                Phone
              </label>
              <input
                id="lead-phone"
                {...register("phone")}
                placeholder="+91 9876543210"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-aim-teal"
              />
              {errors.phone && (
                <p className="mt-1 text-[11px] text-red-600">{errors.phone.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="lead-email" className="block text-xs font-medium text-slate-700">
                Email
              </label>
              <input
                id="lead-email"
                type="email"
                {...register("email")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-aim-teal"
              />
            </div>

            <div>
              <label htmlFor="lead-sector" className="block text-xs font-medium text-slate-700">
                Sector
              </label>
              <input
                id="lead-sector"
                {...register("sector")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-aim-teal"
              />
            </div>

            <div>
              <label htmlFor="lead-subsector" className="block text-xs font-medium text-slate-700">
                Sub-Sector
              </label>
              <input
                id="lead-subsector"
                {...register("subSector")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-aim-teal"
              />
            </div>

            <div>
              <label htmlFor="lead-city" className="block text-xs font-medium text-slate-700">
                City
              </label>
              <input
                id="lead-city"
                {...register("city")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-aim-teal"
              />
            </div>

            <div>
              <label htmlFor="lead-state" className="block text-xs font-medium text-slate-700">
                State
              </label>
              <input
                id="lead-state"
                {...register("state")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-aim-teal"
              />
            </div>

            <div>
              <label htmlFor="lead-source" className="block text-xs font-medium text-slate-700">
                Data Source
              </label>
              <input
                id="lead-source"
                {...register("dataSource")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-aim-teal"
              />
            </div>

            <div>
              <label htmlFor="lead-verification" className="block text-xs font-medium text-slate-700">
                Verification Status
              </label>
              <select
                id="lead-verification"
                {...register("verificationStatus")}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-aim-teal"
              >
                <option value="PENDING">PENDING</option>
                <option value="VERIFIED">VERIFIED</option>
                <option value="INCOMPLETE">INCOMPLETE</option>
                <option value="INVALID">INVALID</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-aim-teal px-4 py-1.5 text-xs font-semibold text-white hover:bg-aim-teal-hover disabled:opacity-60"
            >
              {isSubmitting ? "Saving..." : editingRecord ? "Save Changes" : "Create Lead"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
