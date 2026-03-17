
import express from "express";
import { ZodError } from "zod";
import { prisma } from "../lib/prisma";
import { getProjectQueryTypes, getProposalsForProjectSchema, refinedCreateProjectSchema } from "../lib/types";
import type { JsonNullableListFilter } from "../generated/prisma/models";
import type { Projects, ProposalStatusEnum } from "../generated/prisma/client";
import type { JsonValue } from "@prisma/client/runtime/client";
import { authMiddleware } from "../middlewares/authMiddleware";

export const router = express.Router();

router.post("/", authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const role = req.role;
    if(role !== "client") {
      return res.status(403).json({
        success: false,
        data: null,
        error: "FORBIDDEN"
      });
    }

    const {title, description, category, budgetMax, budgetMin, deadline, requiredSkills} = refinedCreateProjectSchema.parse(req.body);
    const project = await prisma.projects.create({
      data: {
        client_id: userId,
        title,
        description,
        category,
        budget_min: budgetMin,
        budget_max: budgetMax,
        deadline: new Date(deadline),
        required_skills: requiredSkills
      }
    });

    return res.status(201).json({
      success: true,
      data: {
        id: project.id,
        clientId: userId,
        title: project.title,
        description: project.description,
        category: project.category,
        budgetMin: project.budget_min,
        budgetMax: project.budget_max,
        deadline: project.deadline.toISOString().split("T")[0], 
        status: project.status,
        requiredSkills: project.required_skills,
        createdAt: project.created_at
      },
      error: null
    });

  } catch(error) {
    if(error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "INVALID_REQUEST",
        error_details: error
      });
    }
    return res.status(500).json({
      success: false,
      data: null,
      error: "SERVER_ERROR",
    });
  }
})


router.get("/", authMiddleware, async (req, res) => {
  try {

    const {category, minBudget, maxBudget, status, skills} = getProjectQueryTypes.parse(req.query);
    const skillsArray = skills?.split("") as JsonNullableListFilter;
    const projects = await prisma.projects.findMany({where: {
      category,
      status,
      required_skills: skillsArray
    }});

    if(minBudget && maxBudget) {
      const minBudgetNum = Number(minBudget);
      const maxBudgetNum = Number(maxBudget);
      projects.filter((project) => ((Number(project.budget_min) >= minBudgetNum && Number(project.budget_min) <= maxBudgetNum) 
        && (Number(project.budget_max) >= maxBudgetNum && Number(project.budget_max) <= maxBudgetNum)
       ))
    } else if(minBudget) {
      projects.filter((project) => (Number(project.budget_min) >= Number(minBudget)));
    } else if(maxBudget) {
      projects.filter((project) => (Number(project.budget_max) <= Number(maxBudget)));
    }

    type ProjectWithProposalCount = Projects & {
      proposalCount: number
    }
    let projectsReturn: ProjectWithProposalCount[] = [];

    for(const project of projects) {
      const proposalCount = (await prisma.proposals.findMany({where: {project_id: project.id}})).length;
      projectsReturn.push({...project, proposalCount});
    }

    return res.status(200).json({
      success: true,
      data: projectsReturn,
      error: null 
    });
  } catch(error) {
    if(error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "INVALID_REQUEST"
      });
    }
    return res.status(500).json({
      success: false,
      data: null,
      error: "SERVER_ERROR",
      error_deatils: error
    });
  }
});

router.post("/:projectId/proposals", authMiddleware, async (req, res) => {
  try {
    const params = req.params;
    const projectId = params.projectId as string;
    
    const project = await prisma.projects.findFirst({where: {id: projectId}});
    if(!project) {
      return res.status(404).json({
        success: false,
        data: null,
        error: "PROJECT_NOT_FOUND"
      });
    }

    const userId = req.userId;

    const user = await prisma.user.findFirst({where: {id: userId}});
    if(user && user.role !== "freelancer") {
      return res.status(403).json({
        success: false,
        data: null,
        error: "FORBIDDEN"
      });
    }

    if(project && project.status !== "open") {
      return res.status(400).json({
        success: false,
        data: null,
        error: "PROJECT_NOT_OPEN"
      });
    }
    const existingProposal = await prisma.proposals.findFirst({where: {project_id: project.id, freelancer_id: userId}});
    if(existingProposal) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "PROPOSAL_ALREADY_EXISTS"
      });
    }

    const { coverLetter, proposedPrice, estimatedDuration} = getProposalsForProjectSchema.parse(req.body);
    const proposal = await prisma.proposals.create({
      data: {
        project_id: projectId,
        freelancer_id: userId,
        cover_letter: coverLetter,
        proposed_price: proposedPrice,
        estimated_duration: estimatedDuration
      }
    });

    return res.status(201).json({
      success: true,
      data: {
        id: proposal.id,
        projectId: proposal.project_id,
        freelancerId: proposal.freelancer_id,
        coverLetter: proposal.cover_letter,
        proposedPrice: proposal.proposed_price,
        estimatedDuration: proposal.estimated_duration,
        status: proposal.status,
        submittedAt: proposal.submitted_at
      }, 
      error: null
    });
  } catch(error) {
    if(error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "INVALID_REQUEST"
      });
    }
    return res.status(500).json({
      success: false,
      data: null,
      error: "SERVER_ERROR",
      error_deatils: error
    });
  }
})

type proposalsReturnType = {
  id: string,
  freelancerId: string,
  freelancerName: string,
  freelancerSkills: JsonValue[],
  coverLetter: string,
  proposedPrice: number,
  estimatedDuration: number,
  status: ProposalStatusEnum,
  submittedAt: Date
}

router.get("/:projectId/proposals", authMiddleware, async (req, res) => {
  try {
    const userId = req.userId; 
    const role = req.role;
    const params = req.params;
    const projectId = params.projectId as string;
    if(role !== "client") {
      return res.status(403).json({
        success: false,
        data: null,
        error: "FORBIDDEN"
      })
    }
    const project = await prisma.projects.findFirst({where: {id: projectId}});
    if(!project) {
      return res.status(404).json({
        success: false,
        data: null,
        error: "PROJECT_NOT_FOUND"
      });
    }
    if(project.client_id !== userId) {
      return res.status(403).json({
        success: false,
        data: null,
        error: "FORBIDDEN"
      });
    }

    const proposals = await prisma.proposals.findMany({where: {project_id: project.id}});
    let proposalsReturn: proposalsReturnType[] = [];

    for(const proposal of proposals) {
      const user = await prisma.user.findFirst({where: {id: proposal.freelancer_id}});
      proposalsReturn.push({
        id: proposal.id,
        freelancerId: proposal.freelancer_id,
        freelancerName: user?.name!,
        freelancerSkills: user?.skills!,
        coverLetter: proposal.cover_letter,
        proposedPrice: Number(proposal.proposed_price),
        estimatedDuration: proposal.estimated_duration,
        status: proposal.status,
        submittedAt: proposal.submitted_at 
      });
    }

    return res.status(200).json({
      success: true,
      data: proposalsReturn,
      error: null
    });
  } catch(error) {
    if(error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "INVALID_REQUEST"
      });
    }
    return res.status(500).json({
      success: false,
      data: null,
      error: "SERVER_ERROR",
    });
  }
});

// additional routes
router.get("/:projectId", authMiddleware, async (req, res) => {
  try {
    const projectId = req.params.projectId as string;
    const project = await prisma.projects.findFirst({where: {id: projectId}});
    return res.status(200).json({
      success: true,
      data: project,
      error: null
    });
  } catch(error) {
    return res.status(500).json({
      success: false,
      data: null,
      error: "SERVER_ERROR"
    });
  }
});
