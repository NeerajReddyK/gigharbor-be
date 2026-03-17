
import express from "express";
import { ZodError } from "zod";
import { createReviewSchema } from "../lib/types";
import { prisma } from "../lib/prisma";
import { authMiddleware } from "../middlewares/authMiddleware";

export const router = express.Router();

router.post("/", authMiddleware, async (req, res) => {

  try {
    const userId = req.userId;
    const role = req.role;

    const {contractId, rating, comment} = createReviewSchema.parse(req.body);
    const contract = await prisma.contracts.findFirst({where: {id: contractId}});
    if(!contract) {
      return res.status(404).json({
        success: false,
        data: null,
        error: "CONTRACT_NOT_FOUND"
      });
    }
    if(contract?.client_id !== userId && contract?.freelancer_id !== userId) {
      return res.status(403).json({
        success: false,
        data: null,
        error: "FORBIDDEN"
      });
    }
    if(contract.status !== "completed") {
      return res.status(400).json({
        success: false,
        data: null,
        error: "CONTRACT_NOT_COMPLETED"
      });
    }
    const alreadyReviewed = await prisma.reviews.findFirst({where: {contract_id: contract.id, reviewer_id: userId}});
    if(alreadyReviewed) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "ALREADY_REVIEWED"
      });
    }

    let revieweeId = "";
    if(role === "client") {
      revieweeId = contract?.freelancer_id!;
    } else if(role === "freelancer") {
      revieweeId = contract?.client_id!;
    }

    const review = await prisma.reviews.create({
      data: {
        contract_id: contract?.id!,
        reviewer_id: userId,
        reviewee_id: revieweeId,
        rating,
        comment,
      }
    });

    // if(role === "freelancer") {
    //   const services = await prisma.services.findMany({
    //     where: {freelancer_id: user.id}
    //   });
    // }
    return res.status(201).json({
      success: true,
      data: {
        id: review.id,
        contractId: contract?.id,
        reviewerId: review.reviewer_id,
        revieweeId: review.reviewee_id,
        rating: review.rating, 
        comment: review.comment,
        createdAt: review.created_at,
      },
      error: null,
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
      error_details: error
    });
  }
})