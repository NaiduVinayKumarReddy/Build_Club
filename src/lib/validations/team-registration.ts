import { z } from "zod";
import type { ClubEvent, EventTeamMember, TeamMemberField } from "@/lib/types/domain";

export const BRANCHES = ["CSE", "ECE", "EEE", "MECH", "CIVIL", "IT", "AI-DS"] as const;
export const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year"] as const;

export const TEAM_MEMBER_FIELDS: ReadonlyArray<{ id: TeamMemberField; label: string }> = [
  { id: "full_name", label: "Full name" },
  { id: "phone", label: "Mobile number" },
  { id: "roll_number", label: "Roll number" },
  { id: "year_of_study", label: "Year of study" },
  { id: "branch", label: "Branch" },
];

export interface TeamRules {
  min: number;
  max: number;
  fields: TeamMemberField[];
}

/** Team settings of an event, or null when people register one by one. */
export function teamRules(event: ClubEvent): TeamRules | null {
  if (!event.team_enabled) return null;
  const min = event.team_min_size ?? 2;
  return {
    min,
    max: Math.max(min, event.team_max_size ?? min),
    fields: event.team_member_fields
      ? ["full_name", ...event.team_member_fields.filter((f) => f !== "full_name")]
      : TEAM_MEMBER_FIELDS.map((f) => f.id),
  };
}

export const emptyTeamMember = (): EventTeamMember => ({
  full_name: "",
  phone: "",
  roll_number: "",
  year_of_study: "",
  branch: "",
});

const tidy = (value: string) => value.replace(/\s+/g, " ").trim();

/** Same form for comparing: "26pa5a1212 " and "26PA5A1212" are one student. */
export const normalizeRoll = (value: string) => value.replace(/\s+/g, "").toUpperCase();

/** "+91 98480 12345", "098480 12345" and "9848012345" are one number, kept as its ten digits. */
export const normalizePhone = (value: string) => {
  const compact = value.replace(/[\s().-]/g, "");
  return compact.replace(/^(?:\+91|91(?=\d{10}$)|0(?=\d{10}$))/, "");
};

/** Apps print the same reference with or without spaces and dashes. */
export const paymentReferenceKey = (value: string) =>
  value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();

const memberSchema = (required: TeamMemberField[]) => {
  const optional = (field: TeamMemberField) => !required.includes(field);
  const choice = (field: TeamMemberField, values: readonly string[], message: string) =>
    z
      .string()
      .trim()
      .default("")
      .refine((v) => values.includes(v) || (!v && optional(field)), { message });
  return z.object({
    full_name: z
      .string()
      .transform(tidy)
      .pipe(
        z
          .string()
          .max(100, "Use up to 100 characters.")
          .refine((v) => v.length >= 2, { message: "Enter the full name." })
      ),
    phone: z
      .string()
      .default("")
      .transform(normalizePhone)
      .pipe(
        z.string().refine((v) => /^[6-9]\d{9}$/.test(v) || (!v && optional("phone")), {
          message: "Enter a 10-digit mobile number.",
        })
      ),
    roll_number: z
      .string()
      .default("")
      .transform(normalizeRoll)
      .pipe(
        z.string().refine((v) => /^[A-Z0-9-]{4,20}$/.test(v) || (!v && optional("roll_number")), {
          message: "Enter the roll number, letters and digits only.",
        })
      ),
    year_of_study: choice("year_of_study", YEARS, "Choose the year of study."),
    branch: choice("branch", BRANCHES, "Choose the branch."),
  });
};

export const teamNameSchema = z
  .string()
  .transform(tidy)
  .pipe(
    z
      .string()
      .min(2, "Enter a team name with at least 2 characters.")
      .max(60, "Use up to 60 characters.")
  );

/** Providers format references differently, so only length and characters are checked. */
export const paymentReferenceSchema = z
  .string()
  .trim()
  .refine((v) => v.length > 0, { message: "Enter the transaction reference from your payment app." })
  .refine((v) => !v || /^[a-zA-Z0-9][a-zA-Z0-9 _/.-]{4,48}$/.test(v), {
    message: "Use 5 to 49 letters, digits, spaces or dashes, as shown in your payment app.",
  })
  .refine((v) => !v || paymentReferenceKey(v).length >= 5, {
    message: "This reference looks too short.",
  });

/** Everything a team submits. The browser checks one step at a time, the server checks it all. */
export function teamRegistrationSchema(rules: TeamRules, paymentRequired: boolean) {
  const size =
    rules.min === rules.max
      ? `A team needs exactly ${rules.min} members.`
      : `A team needs ${rules.min} to ${rules.max} members.`;
  return z.object({
    event_id: z.string().min(1).max(80),
    /** Chosen once per attempt, so a retry after a lost connection is not a second entry. */
    submission_key: z.string().regex(/^[\w-]{8,64}$/),
    team_name: teamNameSchema,
    members: z
      .array(memberSchema(rules.fields))
      .min(rules.min, size)
      .max(rules.max, size)
      .superRefine((members, ctx) => {
        const seen = new Map<string, number>();
        members.forEach((member, index) => {
          const roll = member.roll_number;
          if (!roll) return;
          const first = seen.get(roll);
          if (first === undefined) seen.set(roll, index);
          else {
            ctx.addIssue({
              code: "custom",
              path: [index, "roll_number"],
              message: `Member ${first + 1} already has this roll number.`,
            });
          }
        });
      }),
    custom_responses: z
      .record(z.string(), z.union([z.string().max(1000), z.boolean()]))
      .optional()
      .default({}),
    payment_reference: paymentRequired
      ? paymentReferenceSchema
      : z.string().max(60).optional().default(""),
    payment_proof_id: paymentRequired
      ? z.string().refine((v) => /^proof-[\w-]{8,60}$/.test(v), {
          message: "Upload a screenshot of the payment.",
        })
      : z.string().max(80).optional().default(""),
  });
}

export type TeamSubmission = z.output<ReturnType<typeof teamRegistrationSchema>>;
