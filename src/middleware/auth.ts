import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config";
import { pool } from "../db";
import type { Role } from "../types";

const auth = (...roles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token = req.headers.authorization;

      if (!token) {
        return res.status(401).json({
          success: false,
          message: "Authentication required",
        });
      }

      let decoded: JwtPayload;
      try {
        decoded = jwt.verify(token, config.jwtSecret) as JwtPayload;
      } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
          return res.status(401).json({
            success: false,
            message: "Invalid or expired token",
          });
        }
        throw error;
      }

      const user = await pool.query(
        `
        SELECT id, role FROM users WHERE id = $1
        `,
        [decoded.id],
      );

      if (user.rowCount === 0) {
        return res.status(401).json({
          success: false,
          message: "Invalid or expired token",
        });
      }

      if (user.rows[0].role !== decoded.role) {
        return res.status(401).json({
          success: false,
          message: "Invalid or expired token",
        });
      }

      if (roles.length && !roles.includes(user.rows[0].role)) {
        return res.status(403).json({
          success: false,
          message: "Permission denied",
        });
      }

      req.user = { id: decoded.id, role: decoded.role };

      next();
      
    } catch (error) {

      next(error);
    }
  };
};

export default auth;

