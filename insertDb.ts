
import express from "express";
import { prisma } from "./lib/prisma";
import bcrypt from "bcrypt";

const app = express();


app.post("/", async (req, res) => {
  const password = "12345678";
  const hashedPassword = await bcrypt.hash(password, 8);
  const userClient = await prisma.user.create({
    data: {
      email: "neeraj@client.com",
      name: "Neeraj",
      password: hashedPassword,
      role: "client"
    }
  });
  const userFreelancer = await prisma.user.create({
    data: {
      email: "neeraj@freelancer.com",
      name: "Neeraj",
      password: hashedPassword,
      role: "freelancer"
    }
  });

  const createProject = await prisma.projects.create({
    data: {
      client_id: userClient.id,
      title: "E-commerce Website Development",
      description: "Need a modern e-commerce platform with payment integration",
      category: "Web Development",
      budget_min: 80000,
      budget_max: 1500000,
      deadline: new Date("2026-07-15"),
      required_skills: ["React", "Node.js", "MongoDB", "Payment Gateway"]
    }
  });

  const createProposal = await prisma.proposals.create({
    data: {
      project_id: createProject.id,
      freelancer_id: userFreelancer.id,
      cover_letter: "kfasdl;jfasklf",
      proposed_price: 120000,
      estimated_duration: 30
    }
  });


  return res.status(200).json({message: "success", proposalId: createProposal.id, projectId: createProject.id});
})

app.listen(3001, (error) => {
  console.log("listening on port 3001");
  if(error) {
    console.error("error: ", error);
  }
})