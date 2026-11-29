
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/app.ts
var import_express4 = __toESM(require("express"), 1);

// src/modules/auth/auth.route.ts
var import_express = require("express");

// src/modules/auth/auth.service.ts
var import_bcrypt = __toESM(require("bcrypt"), 1);

// src/db/index.ts
var import_pg = require("pg");

// src/config/index.ts
var import_dotenv = __toESM(require("dotenv"), 1);
var import_path = __toESM(require("path"), 1);
import_dotenv.default.config({
  path: import_path.default.join(process.cwd(), ".env")
});
var config = {
  port: process.env.PORT,
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET
};
var config_default = config;

// src/db/index.ts
var pool = new import_pg.Pool({
  connectionString: config_default.databaseUrl
});
var initDB = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      date TIMESTAMPTZ NOT NULL,
      location TEXT NOT NULL,
      total_seats INTEGER NOT NULL CHECK (total_seats > 0),
      available_seats INTEGER NOT NULL CHECK (available_seats >= 0 AND available_seats <= total_seats),
      price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
      organizer_id INTEGER NOT NULL REFERENCES users(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS bookings (
      id SERIAL PRIMARY KEY,
      event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      attendee_id INTEGER NOT NULL REFERENCES users(id),
      tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
      total_price NUMERIC(14, 2) NOT NULL CHECK (total_price >= 0),
      status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  console.log("Database connected!");
};

// src/modules/auth/auth.service.ts
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);
var signupUserIntoDB = async (payload) => {
  const { name, email, password, role = "attendee" } = payload;
  const hashedPassword = await import_bcrypt.default.hash(password, 10);
  const user = await pool.query(
    `
    INSERT INTO users (name,email,password,role)
    VALUES ($1, $2, $3, $4)
    RETURNING id, name, email, role, created_at, updated_at
    `,
    [name, email, hashedPassword, role]
  );
  return user.rows[0];
};
var loginUserIntoDB = async (payload) => {
  const { email, password } = payload;
  const user = await pool.query(
    `
    SELECT id, name, email, password, role FROM users WHERE email = $1
    `,
    [email]
  );
  if (user.rowCount === 0) {
    throw new Error("Invalid email or password");
  }
  const matchPassword = await import_bcrypt.default.compare(password, user.rows[0].password);
  if (!matchPassword) {
    throw new Error("Invalid email or password");
  }
  const jwtPayload = {
    id: user.rows[0].id,
    role: user.rows[0].role
  };
  const token = import_jsonwebtoken.default.sign(jwtPayload, config_default.jwtSecret, {
    expiresIn: "7d"
  });
  return {
    token,
    user: {
      id: user.rows[0].id,
      name: user.rows[0].name,
      email: user.rows[0].email,
      role: user.rows[0].role
    }
  };
};
var authService = {
  signupUserIntoDB,
  loginUserIntoDB
};

// src/utils/sencResponse.ts
var sendResponse = (res, response) => {
  res.status(response.statusCode).json({
    success: response.success,
    message: response.message,
    data: response.data
  });
};
var sencResponse_default = sendResponse;

// src/modules/auth/auth.controller.ts
var signupUser = async (req, res, next) => {
  try {
    const result = await authService.signupUserIntoDB(req.body || {});
    sencResponse_default(res, {
      statusCode: 201,
      success: true,
      message: "User registered successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var loginUser = async (req, res, next) => {
  try {
    const result = await authService.loginUserIntoDB(req.body || {});
    sencResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Login successful",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
var authController = {
  signupUser,
  loginUser
};

// src/modules/auth/auth.route.ts
var router = (0, import_express.Router)();
router.post("/signup", authController.signupUser);
router.post("/login", authController.loginUser);
var authRoute = router;

// src/modules/event/event.route.ts
var import_express2 = require("express");

// src/middleware/auth.ts
var import_jsonwebtoken2 = __toESM(require("jsonwebtoken"), 1);
var auth = (...roles) => {
  return async (req, res, next) => {
    try {
      const token = req.headers.authorization;
      if (!token) {
        return res.status(401).json({
          success: false,
          message: "Authentication required"
        });
      }
      let decoded;
      try {
        decoded = import_jsonwebtoken2.default.verify(token, config_default.jwtSecret);
      } catch (error) {
        if (error instanceof import_jsonwebtoken2.default.JsonWebTokenError) {
          return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
          });
        }
        throw error;
      }
      const user = await pool.query(
        `
        SELECT id, role FROM users WHERE id = $1
        `,
        [decoded.id]
      );
      if (user.rowCount === 0) {
        return res.status(401).json({
          success: false,
          message: "Invalid or expired token"
        });
      }
      if (user.rows[0].role !== decoded.role) {
        return res.status(401).json({
          success: false,
          message: "Invalid or expired token"
        });
      }
      if (roles.length && !roles.includes(user.rows[0].role)) {
        return res.status(403).json({
          success: false,
          message: "Permission denied"
        });
      }
      req.user = { id: decoded.id, role: decoded.role };
      next();
    } catch (error) {
      next(error);
    }
  };
};
var auth_default = auth;

// src/modules/event/event.service.ts
var create = async (payload, user) => {
  const { title, description, category, date, location, total_seats, price } = payload;
  const result = await pool.query(
    `INSERT INTO events
      (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8) RETURNING *`,
    [title, description, category, date, location, total_seats, price, user.id]
  );
  return result.rows[0];
};
var list = async (search) => {
  let sql = "SELECT * FROM events ORDER BY created_at DESC";
  let params = [];
  if (search) {
    sql = "SELECT * FROM events WHERE title ILIKE $1 OR description ILIKE $1 ORDER BY created_at DESC";
    params = [`%${search}%`];
  }
  const result = await pool.query(sql, params);
  return result.rows;
};
var get = async (id) => {
  const result = await pool.query(
    `SELECT e.*, json_build_object('id', u.id, 'name', u.name, 'email', u.email) AS organizer
     FROM events e JOIN users u ON u.id = e.organizer_id WHERE e.id = $1`,
    [id]
  );
  if (!result.rows[0])
    throw new Error("Event not found");
  return result.rows[0];
};
var update = async (id, payload, user) => {
  const { title, description, category, date, location, total_seats, price } = payload;
  const event = await pool.query(`
    SELECT * FROM events WHERE id = $1
    `, [id]);
  if (!event.rows[0])
    throw new Error("Event not found");
  let availableSeats = event.rows[0].available_seats;
  if (total_seats !== void 0) {
    const bookings = await pool.query(
      "SELECT COALESCE(SUM(tickets_booked), 0) AS sold FROM bookings WHERE event_id = $1 AND status = 'confirmed'",
      [id]
    );
    availableSeats = Number(total_seats) - Number(bookings.rows[0].sold);
    if (availableSeats < 0) throw new Error("Total seats cannot be lower than confirmed tickets sold");
  }
  const result = await pool.query(
    `UPDATE events SET
       title = COALESCE($1, title),
       description = COALESCE($2, description),
       category = COALESCE($3, category),
       date = COALESCE($4, date),
       location = COALESCE($5, location),
       total_seats = COALESCE($6, total_seats),
       price = COALESCE($7, price),
       available_seats = $8,
       updated_at = NOW()
     WHERE id = $9 RETURNING *`,
    [
      title ?? null,
      description ?? null,
      category ?? null,
      date ?? null,
      location ?? null,
      total_seats ?? null,
      price ?? null,
      availableSeats,
      id
    ]
  );
  return result.rows[0];
};
var remove = async (id, user) => {
  const event = await pool.query("SELECT * FROM events WHERE id = $1", [id]);
  if (!event.rows[0]) throw new Error("Event not found");
  if (user.role !== "organizer" || event.rows[0].organizer_id !== user.id) throw new Error("Permission denied");
  const bookings = await pool.query(
    "SELECT id FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1",
    [id]
  );
  if (bookings.rows[0]) throw new Error("Event has confirmed bookings");
  await pool.query("DELETE FROM events WHERE id = $1", [id]);
  return null;
};
var eventService = {
  create,
  list,
  get,
  update,
  remove
};

// src/modules/event/event.controller.ts
var create2 = async (req, res) => {
  const data = await eventService.create(req.body, req.user);
  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data
  });
};
var list2 = async (req, res) => {
  const data = await eventService.list(req.query.search);
  res.json({
    success: true,
    message: "Events retrieved successfully",
    data
  });
};
var get2 = async (req, res) => {
  const data = await eventService.get(req.params.id);
  res.json({
    success: true,
    message: "Event retrieved successfully",
    data
  });
};
var update2 = async (req, res) => {
  const data = await eventService.update(
    req.params.id,
    req.body || {},
    req.user
  );
  res.json({
    success: true,
    message: "Event updated successfully",
    data
  });
};
var remove2 = async (req, res) => {
  const data = await eventService.remove(req.params.id, req.user);
  res.json({
    success: true,
    message: "Event deleted successfully",
    data
  });
};
var eventController = {
  create: create2,
  list: list2,
  get: get2,
  update: update2,
  remove: remove2
};

// src/modules/event/event.route.ts
var router2 = (0, import_express2.Router)();
router2.post("/", auth_default("organizer"), eventController.create);
router2.get("/", eventController.list);
router2.get("/:id", eventController.get);
router2.patch("/:id", auth_default(), eventController.update);
router2.delete("/:id", auth_default(), eventController.remove);
var eventRoute = router2;

// src/modules/booking/booking.route.ts
var import_express3 = require("express");

// src/modules/booking/booking.service.ts
var create3 = async (payload, userId) => {
  const { event_id, tickets_booked } = payload || {};
  const event = await pool.query(
    "SELECT * FROM events WHERE id = $1",
    [event_id]
  );
  if (!event.rows[0]) {
    throw new Error("Event not found");
  }
  if (event.rows[0].organizer_id === userId) {
    throw new Error("You cannot book your own event");
  }
  if (event.rows[0].available_seats < tickets_booked) {
    throw new Error("Insufficient available seats for this event");
  }
  await pool.query(
    "UPDATE events SET available_seats = available_seats - $1, updated_at = NOW() WHERE id = $2",
    [tickets_booked, event_id]
  );
  const result = await pool.query(
    `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
     VALUES ($1, $2, $3, $3::integer::numeric * $4::numeric)
     RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
    [event_id, userId, tickets_booked, event.rows[0].price]
  );
  return result.rows[0];
};
var list3 = async (userId) => {
  const result = await pool.query(
    `SELECT b.id, json_build_object('id', e.id, 'title', e.title, 'date', e.date, 'location', e.location) AS event,
       b.tickets_booked, b.total_price, b.status, b.created_at
     FROM bookings b JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1 ORDER BY b.created_at DESC`,
    [userId]
  );
  return result.rows;
};
var cancel = async (id, userId) => {
  const booking = await pool.query("SELECT * FROM bookings WHERE id = $1", [
    id
  ]);
  if (!booking.rows[0]) throw new Error("Booking not found");
  if (booking.rows[0].attendee_id !== userId)
    throw new Error("Permission denied");
  if (booking.rows[0].status === "cancelled")
    throw new Error("Booking already cancelled");
  const result = await pool.query(
    `UPDATE bookings SET status = 'cancelled', updated_at = NOW()
     WHERE id = $1 RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
    [id]
  );
  await pool.query(
    "UPDATE events SET available_seats = available_seats + $1, updated_at = NOW() WHERE id = $2",
    [booking.rows[0].tickets_booked, booking.rows[0].event_id]
  );
  return result.rows[0];
};
var bookingService = {
  create: create3,
  list: list3,
  cancel
};

// src/modules/booking/booking.controller.ts
var create4 = async (req, res) => {
  const data = await bookingService.create(req.body, req.user.id);
  res.status(201).json(
    {
      success: true,
      message: "Tickets booked successfully",
      data
    }
  );
};
var list4 = async (req, res) => {
  const data = await bookingService.list(req.user.id);
  res.json(
    {
      success: true,
      message: "Bookings retrieved successfully",
      data
    }
  );
};
var cancel2 = async (req, res) => {
  const data = await bookingService.cancel(
    req.params.id,
    req.user.id
  );
  res.json({
    success: true,
    message: "Booking cancelled successfully",
    data
  });
};
var bookingController = {
  create: create4,
  list: list4,
  cancel: cancel2
};

// src/modules/booking/booking.route.ts
var router3 = (0, import_express3.Router)();
router3.use(auth_default());
router3.post("/", bookingController.create);
router3.get("/", bookingController.list);
router3.patch("/:id/cancel", bookingController.cancel);
var bookingRoute = router3;

// src/middleware/globalErrorHandler.ts
var globalErrorHandler = (error, req, res, _next) => {
  if (error instanceof Error) {
    if (error.message === "Event not found" || error.message === "Booking not found") {
      res.status(404).json({ success: false, message: error.message });
      return;
    }
    if (error.message === "You cannot book your own event" || error.message === "Permission denied") {
      res.status(403).json({ success: false, message: error.message });
      return;
    }
    if (error.message === "Booking already cancelled") {
      res.status(409).json({ success: false, message: error.message });
      return;
    }
    if (error.message === "Event has already started" || error.message === "Insufficient available seats for this event" || error.message === "Event has confirmed bookings" || error.message === "Total seats cannot be lower than confirmed tickets sold") {
      res.status(400).json({ success: false, message: error.message });
      return;
    }
  }
  if (error instanceof Error && error.message === "Invalid email or password") {
    res.status(401).json({ success: false, message: error.message });
    return;
  }
  if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
    res.status(409).json({ success: false, message: "Email already registered" });
    return;
  }
  if (error instanceof Error && "statusCode" in error && typeof error.statusCode === "number") {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ..."errors" in error ? { errors: error.errors } : {}
    });
    return;
  }
  if (error instanceof SyntaxError && "status" in error && error.status === 400) {
    res.status(400).json({
      success: false,
      message: "Validation Error",
      errors: [{ field: "body", message: "Invalid JSON" }]
    });
    return;
  }
  console.error("Unhandled request error:", error);
  res.status(500).json({ success: false, message: "Internal server error" });
};
var globalErrorHandler_default = globalErrorHandler;

// src/app.ts
var app = (0, import_express4.default)();
app.use(import_express4.default.json());
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "My Home Route",
    data: {
      Organizer: "organizer",
      Events: "events",
      Bookings: "bookings"
    }
  });
});
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});
app.use(globalErrorHandler_default);
var app_default = app;

// src/server.ts
var main = async () => {
  initDB();
  app_default.listen(config_default.port, () => {
    console.log(`The server is running on ${config_default.port}`);
  });
};
main();
//# sourceMappingURL=server.cjs.map