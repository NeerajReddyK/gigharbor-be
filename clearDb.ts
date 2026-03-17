
// clear db before running tests.

import express from "express";
import { prisma } from "./lib/prisma";

const app = express();

app.post("/", async (req, res) => {
  try {
    const reviews = await prisma.reviews.deleteMany();
    const milestones = await prisma.milestones.deleteMany();
    const contracts = await prisma.contracts.deleteMany();
    const proposals = await prisma.proposals.deleteMany();
    const projects = await prisma.projects.deleteMany();
    const services = await prisma.services.deleteMany();
    const users = await prisma.user.deleteMany();
    res.status(200).json({message: "success"});
  } catch(error) {
    res.status(500).json({message: "Internal server error", error});
  }
})

app.listen(3001, () => {
  console.log("listening on 3001 for clearDb");
})