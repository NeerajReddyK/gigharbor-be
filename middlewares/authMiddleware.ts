
import express from "express";
import jwt, { JsonWebTokenError, type JwtPayload } from "jsonwebtoken";

const app = express();

export const authMiddleware = app.use((req, res, next) => {
  try {
    const token = req.get("Authorization")?.split(" ")[1];
    const decodedToken = jwt.verify(token!, process.env.JWTSECRET!) as JwtPayload;
    req.userId = decodedToken.id;
    req.email = decodedToken.email;
    req.role = decodedToken.role;
    next();
  } catch(error) {
    if(error instanceof JsonWebTokenError) {
      return res.status(401).json({
        success: false,
        data: null,
        error: "UNAUTHORIZED"
      })
    }
  }
});

