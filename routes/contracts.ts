
import express from "express";
import { ZodError } from "zod";
import { prisma } from "../lib/prisma";
import { getContractsQuerySchema } from "../lib/types";
import { authMiddleware } from "../middlewares/authMiddleware";

export const router = express.Router();

router.get("/", authMiddleware, async (req, res) => {
  // there is filter named filter by user role. which isn't seeming correct. ignoring for now. check while testing.
  try {
    const userId = req.userId;
    const user = await prisma.user.findFirst({where: {id: userId}});
    const {status, role} = getContractsQuerySchema.parse(req.query);

    let contracts;
    if(user && user.role === "client") {
      contracts = await prisma.contracts.findMany({where: {client_id: userId, status}});
    } else if(user && user.role === "freelancer") {
      contracts = await prisma.contracts.findMany({where: {freelancer_id: userId, status}});
    }

    let returnObject = [];
    if(contracts) {
      for(const contract of contracts) {
        const project = await prisma.projects.findFirst({where: {id: contract.project_id}});
        const freelancer = await prisma.user.findFirst({where: {id: contract.freelancer_id}});
        const client = await prisma.user.findFirst({where: {id: contract.client_id}});
        const milestones = await prisma.milestones.findMany({where: {contract_id: contract.id}, orderBy: {order_index: "asc"}});
        let currentMileStone = new Array();
        for (const milestone of milestones) {
          if(milestone.status !== "approved") {
            currentMileStone.push({
              id: milestone.id,
              title: milestone.title,
              status: milestone.status,
              dueDate: milestone.due_date
            });
            break;
          }
        }
        returnObject.push({
          id: contract.id,
          projectId: contract.project_id,
          projectTitle: project?.title,
          freelancerId: contract.freelancer_id,
          freelancerName: freelancer?.name,
          clientId: contract.client_id,
          clientName: client?.name,
          totalAmount: Number(contract.total_amount),
          status: contract.status,
          startedAt: contract.started_at,
          completedAt: contract.completed_at,
          currentMileStone
        });
      }
    }

    return res.status(200).json({
      success: true,
      data: returnObject,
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