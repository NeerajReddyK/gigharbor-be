
import express from "express";
import {  ZodError } from "zod";
import { prisma } from "../lib/prisma";
import { authMiddleware } from "../middlewares/authMiddleware";

export const router = express.Router();

router.put("/:milestoneId/submit", authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const role = req.role;
    if(role !== "freelancer") {
      return res.status(403).json({
        success: false,
        data: null,
        error: "FORBIDDEN"
      });
    }
    const milestoneId = req.params.milestoneId as string;
    const milestone = await prisma.milestones.findFirst({where: {id: milestoneId}});
    if(!milestone) {
      return res.status(404).json({
        success: false,
        data: null,
        error: "MILESTONE_NOT_FOUND"
      });
    }

    const contract = await prisma.contracts.findFirst({where: {id: milestone?.contract_id}});
    if(contract?.freelancer_id !== userId) {
      return res.status(403).json({
        success: false,
        data: null,
        error: "FORBIDDEN"
      });
    }

    if(milestone.status === "approved" || milestone.status === "submitted") {
      return res.status(400).json({
        success: false,
        data: null,
        error: "MILESTONE_ALREADY_SUBMITTED"
      });
    }
    const milestones = await prisma.milestones.findMany({where: {contract_id: milestone?.contract_id}, orderBy: {order_index: "asc"}});
    let accept = true;
    for(const currMilestone of milestones) {
      if(milestone && (currMilestone.order_index < milestone?.order_index) && (currMilestone.status !== "approved")) {
        accept = false;
      }
    }
    if(!accept) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "PREVIOUS_MILESTONE_INCOMPLETE"
      });
    }

    const updatedMilestone = await prisma.milestones.update({
      where: {id: milestoneId},
      data: {status: "submitted", submitted_at: new Date()}
    });

    return res.status(200).json({
      success: true,
      data: {
        id: updatedMilestone.id,
        contractId: updatedMilestone.contract_id,
        title: updatedMilestone.title,
        description: updatedMilestone.description,
        amount: updatedMilestone.amount,
        dueDate: updatedMilestone.due_date,
        orderIndex: updatedMilestone.order_index,
        status: updatedMilestone.status,
        submittedAt: updatedMilestone.submitted_at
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

router.put("/:milestoneId/approve", authMiddleware, async (req, res) => {

  try {
    const userId = req.userId;
    const milestoneId = req.params.milestoneId as string;
    const milestone = await prisma.milestones.findFirst({where: {id: milestoneId}});
    if(!milestone) {
      return res.status(404).json({
        success: false,
        data: null,
        error: "MILESTONE_NOT_FOUND"
      });
    }
    const contract = await prisma.contracts.findFirst({where: {id: milestone?.contract_id}});
    if(contract?.client_id !== userId) {
      return res.status(403).json({
        success: false,
        data: null,
        error: "FORBIDDEN"
      });
    }
    if(milestone?.status === "pending") {
      return res.status(400).json({
        success: false,
        data: null,
        error: "MILESTONE_NOT_SUBMITTED"
      });
    }
    if(milestone?.status === "approved") {
      return res.status(400).json({
        success: false,
        data: null,
        error: "MILESTONE_ALREADY_APPROVED"
      });
    }

    const updatedMilestone = await prisma.milestones.update({
      where: {id: milestone.id},
      data: {status: "approved"}
    });

    const milestones = await prisma.milestones.findMany({where: {contract_id: contract?.id}});
    if(milestones[milestones.length - 1]?.status === "approved") {
      await prisma.contracts.update({
        where: {id: contract?.id},
        data: {status: "completed", completed_at: new Date()}
      });
      await prisma.projects.update({
        where: {id: contract?.project_id},
        data: {status: "completed"}
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: milestone.id,
        contractId: contract?.id,
        title: milestone.title,
        status: updatedMilestone.status,
        approvedAt: new Date()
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