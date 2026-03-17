
import express from "express";
import {router as authRotuer} from "./auth";
import {router as serviceRouter} from "./services";
import {router as projectsRouter} from "./projects";
import {router as proposalRouter} from "./proposals";
import {router as contractRouter} from "./contracts";
import {router as milestoneRouter} from "./milestones";
import {router as reviewsRouter} from "./reviews";

export const router = express.Router();

router.use("/auth", authRotuer);
router.use("/services", serviceRouter);
router.use("/projects", projectsRouter);
router.use("/proposals", proposalRouter);
router.use("/contracts", contractRouter);
router.use("/milestones", milestoneRouter);
router.use("/reviews", reviewsRouter);