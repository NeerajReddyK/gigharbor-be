
import express from "express";
import { createServiceSchema } from "../lib/types";
import { success, ZodError } from "zod";
import { prisma } from "../lib/prisma";
import { authMiddleware } from "../middlewares/authMiddleware";
import e from "express";

export const router = express.Router();

router.post("/", authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const role = req.role
    if(role === "client") {
      return res.status(403).json({
        success: false,
        data: null,
        error: "FORBIDDEN"
      });
    } 

    const { title, description, category, pricingType, price, deliveryDays } = createServiceSchema.parse(req.body);
    const service = await prisma.services.create({
      data: {
        freelancer_id: userId,
        title,
        description,
        category,
        pricing_type: pricingType,
        price: price,
        delivery_days: deliveryDays
      }
    });

    return res.status(201).json({
      success: true,
      data: {
        id: service.id,
        freelancerId: service.freelancer_id,
        title: service.title,
        description: service.description,
        category: service.category,
        pricingType: service.pricing_type,
        price: Number(service.price),
        deliveryDays: service.delivery_days,
        rating: Number(service.rating),
        totalReviews: service.total_reviews
      },
      error: null
    });

  } catch(error) {
    if(error instanceof ZodError) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "INVALID_REQUEST",
        error_desc: error
      });
    }
    return res.status(500).json({
      success: false,
      data: null,
      error: "SERVER_ERROR",
    })
  }
});

// additional routes
router.get("/", authMiddleware, async (req, res) => {
  try {
    const role = req.role;
    if(role !== "client") {
      return res.status(403).json({
        success: false,
        data: null,
        error: "UNAUTHORIZED"
      });
    }
    const services = await prisma.services.findMany({take: 10});
    return res.status(200).json({
      success: true,
      data: services,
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

router.get("/:serviceId", authMiddleware, async (req, res) => {
  try {
    const serviceId = req.params.serviceId as string;
    const service = await prisma.services.findFirst({where: {id: serviceId}});
    if(!service) {
      return res.status(404).json({
        success: false,
        data: null,
        error: "SERVICE_NOT_FOUND"
      });
    }
    return res.status(200).json({
      success: true,
      data: service,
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