
import express from "express";
import {  ZodError } from "zod";
import { acceptProposalSchema } from "../lib/types";
import { prisma } from "../lib/prisma";
import { authMiddleware } from "../middlewares/authMiddleware";

export const router = express.Router();

router.put("/:proposalId/accept", authMiddleware, async (req, res) => {
  try {
    const userId = req.userId; 
    const proposalId = req.params.proposalId as string;

    const proposal = await prisma.proposals.findFirst({where: {id: proposalId}});
    const project = await prisma.projects.findFirst({where: {id: proposal?.project_id}});
    if(!proposal) {
      return res.status(404).json({
        success: false,
        data: null,
        error: "PROPOSAL_NOT_FOUND"
      });
    }
    if(project?.client_id !== userId) {
      return res.status(403).json({
        success: false,
        data: null,
        error: "FORBIDDEN"
      });
    }
    if(proposal.status !== "pending") {
      return res.status(400).json({
        success: false,
        data: null,
        error: "PROPOSAL_ALREADY_PROCESSED"
      });
    }

    const { milestones } = acceptProposalSchema.parse(req.body);
    let totalAmount = 0;
    for(const milestone of milestones) {
      totalAmount += milestone.amount;
    }
    if(Number(proposal.proposed_price) !== totalAmount) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "INVALID_MILESTONE_AMOUNTS"
      });
    }

    // reject all other proposals for the projectId
    await prisma.proposals.updateMany({
      where: {project_id: project?.id},
      data: {status: "rejected"}
    });
    // mark the accepted proposal
    const updatedProposal = await prisma.proposals.update({
      where: {id: proposal.id},
      data: {status: "accepted"}
    });

    const contract = await prisma.contracts.create({
      data: {
        project_id: project?.id!,
        freelancer_id: proposal.freelancer_id,
        client_id: project?.client_id!,
        total_amount: proposal.proposed_price,
        status: "active"
      }
    });

    const numberOfMilestones = milestones.length;
    let createMilestones = new Array(numberOfMilestones);

    let currentNumOfMilestone = 1;
    for(const milestone of milestones) {
      const dbCreateMilestone = await prisma.milestones.create({
        data: {
          contract_id: contract.id,
          title: milestone?.title!,
          description: milestone?.description || "",
          amount: milestone?.amount!,
          due_date: new Date(milestone?.dueDate!),
          order_index: currentNumOfMilestone,
          status: "pending"
        }
      });
 
      createMilestones[currentNumOfMilestone - 1] = ({
        id: dbCreateMilestone.id,
        contractId: contract.id,
        title: dbCreateMilestone.title,
        description: dbCreateMilestone.description,
        amount: dbCreateMilestone.amount,
        dueDate: dbCreateMilestone.due_date.toISOString(),
        orderIndex: dbCreateMilestone.order_index,
        status: dbCreateMilestone.status 
      });
      currentNumOfMilestone ++;
    }

    return res.status(200).json({
      success: true,
      data: {
        proposal: {
          id: proposal.id,
          status: updatedProposal.status
        },
        contract: {
          id: contract.id,
          projectId: contract.project_id,
          freelancerId: contract.freelancer_id,
          clientId: contract.client_id,
          totalAmount: Number(contract.total_amount),
          status: contract.status,
          startedAt: contract.started_at
        },
        milestones: createMilestones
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
    });
  }
});

// additional routes

router.get("/:projectId", authMiddleware, async (req, res) => {
  try {
    const projectId = req.params.projectId as string;
    const proposals = await prisma.proposals.findMany({where: {project_id: projectId}});
    return res.status(200).json({
      success: true,
      data: proposals,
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
