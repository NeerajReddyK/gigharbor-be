import z, { email } from "zod";
import { ContractStatusEnum, PricingEnum, ProjectStatusEnum, roleEnum } from "../generated/prisma/enums";

export const signupSchema = z.object({
  name: z.string(),
  email: z.email(),
  password: z.string(),
  role: z.enum(roleEnum).default("client"),
  bio: z.string().optional(),
  skills: z.array(z.string()).default([]),
  hourly_rate: z.string().regex(/^\d{1,8}(\.\d{1,2})?$/).optional(),
  profile_image: z.string().optional()
});

export const loginSchema = z.object({
  email: z.email(),
  password: z.string()
});

export const createServiceSchema = z.object({
  title: z.string(),
  description: z.string(),
  category: z.string(),
  pricingType: z.enum(PricingEnum),
  price: z.number(),
  deliveryDays: z.number().int()
});

const createProjectSchema = z.object({
  title: z.string(),
  description: z.string(),
  category: z.string(),
  budgetMin: z.number().int(),
  budgetMax: z.number().int(),
  deadline: z.iso.date(),
  requiredSkills: z.array(z.string()).default([])
})

const now = new Date();
export const refinedCreateProjectSchema = createProjectSchema.refine(obj => obj.budgetMin <= obj.budgetMax && now <= new Date(obj.deadline));

export const getProjectQueryTypes = z.object({
  category: z.string().optional(),
  minBudget: z.string().optional(),
  maxBudget: z.string().optional(),
  status: z.enum(ProjectStatusEnum).optional(),
  skills: z.string().optional()
});

export const getProposalsForProjectSchema = z.object({
  coverLetter: z.string(),
  proposedPrice: z.number().int(),
  estimatedDuration: z.number().int()
});

export const acceptProposalSchema = z.object({
  milestones: z.array(z.object({
    title: z.string(),
    description: z.string().optional(),
    amount: z.number().int(),
    dueDate: z.string()
  }))
});

export const getContractsQuerySchema = z.object({
  status: z.enum(ContractStatusEnum).optional(),
  role: z.enum(roleEnum).optional()
});

export const createReviewSchema = z.object({
  contractId: z.string(),
  rating: z.number().int().min(0).max(5),
  comment: z.string()
});