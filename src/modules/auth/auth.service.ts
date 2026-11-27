import bcrypt from "bcrypt";
import { pool } from "../../db";
import jwt from "jsonwebtoken";
import config from "../../config";

const signupUserIntoDB = async (payload: {
  name: string;
  email: string;
  password: string;
  role?: string;
}) => {
  const { name, email, password, role = "attendee" } = payload;

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await pool.query(
    `
    INSERT INTO users (name, email, password, role)
    VALUES ($1, $2, $3, $4)
    RETURNING id, name, email, role, created_at, updated_at
    `,
    [name, email, hashedPassword, role],
  );

  return user.rows[0];
};

const loginUserIntoDB = async (payload: {
  email: string;
  password: string;
}) => {
  const { email, password } = payload;

  const user = await pool.query(
    `
    SELECT id, name, email, password, role FROM users WHERE email = $1
    `,
    [email],
  );

  if (user.rowCount === 0) {
    throw new Error("Invalid email or password");
  }

  const matchPassword = await bcrypt.compare(password, user.rows[0].password);

  if (!matchPassword) {
    throw new Error("Invalid email or password");
  }

  const jwtPayload = {
    id: user.rows[0].id,
    role: user.rows[0].role,
  };

  const token = jwt.sign(jwtPayload, config.jwtSecret, {
    expiresIn: "7d",
  });

  return {
    token,
    user: {
      id: user.rows[0].id,
      name: user.rows[0].name,
      email: user.rows[0].email,
      role: user.rows[0].role,
    },
  };
};

export const authService = {
  signupUserIntoDB,
  loginUserIntoDB,
};

