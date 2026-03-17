
import express from "express";
import { ZodError } from "zod";
import { loginSchema, signupSchema } from "../lib/types";
import { prisma } from "../lib/prisma";
import bcrypt from "bcrypt";
import jwt, { JsonWebTokenError, type JwtPayload } from "jsonwebtoken";

export const router = express.Router();

router.post("/signup", async (req, res) => {
  try {
    const {name, email, password, role, bio, skills, hourly_rate, profile_image} = signupSchema.parse(req.body);
    const checkExistingUser = await prisma.user.findFirst({where: {email}});
    if(checkExistingUser) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "EMAIL_ALREADY_EXISTS"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 8);

    const createUser = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword, 
        role,
        bio,
        skills,  
        hourly_rate,
        profile_image
      }
    });


    return res.status(201).json({
      success: true,
      data: createUser,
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
      "success": false,
      "data": null,
      "error": "SERVER_ERROR",
    });
  }
})


router.post("/login", async (req, res) => {
  try {
    const {email, password} = loginSchema.parse(req.body);

    const checkDb = await prisma.user.findFirst({where: {email}})
    if(checkDb) {
      const checkPassword = await bcrypt.compare(password, checkDb.password)
      const userId = checkDb.id;
      if(checkPassword) {
        const token = jwt.sign({email, id: userId, role: checkDb.role}, process.env.JWTSECRET!);
        return res.status(200).json({
          success: true,
          data: {
            token,
            user: {
              id: checkDb.id,
              name: checkDb.name,
              email: checkDb.email,
              role: checkDb.role
            }
          },
          error: null
        });
      }
    }

    return res.status(401).json({
      success: false,
      data: null,
      error: "INVALID_CREDENTIALS"
    });

  } catch(error) {
    if(error instanceof ZodError) {
      return res.status(400).json({
        "success": false,
        "data": null,
        "error": "INVALID_REQUEST"
      });
    }
    return res.status(500).json({
      "success": false,
      "data": null,
      "error": "SERVER_ERROR"
    });
  }
});

router.post("/me", async (req, res) => {
  try {
    const token = req.get("Authorization")?.split(" ")[1];

    const decodedToken = jwt.verify(token!, process.env.JWTSECRET!) as JwtPayload;

    const userId = decodedToken.id;

    const user = await prisma.user.findFirst({where: {id: userId}});
    if(!user) {
      return res.status(404).json({
        success: false,
        data: null,
        error: "USER_NOT_FOUND"
      });
    }

    return res.status(200).json({
      success: true,
      data: {...user},
      error: null
    });

  } catch(error) {
    if(error instanceof JsonWebTokenError) {
      return res.status(401).json({
        success: false,
        data: null,
        error: "UNAUTHORIZED",
      });
    }
    return res.status(500).json({
      success: false,
      data: null,
      error: "SERVER_ERROR"
    });
  }
})