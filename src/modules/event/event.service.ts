import { pool } from "../../db";
import type { AuthUser } from "../../types";

const create = async (payload: Record<string, unknown>, user: AuthUser) => {
  const { title, description, category, date, location, total_seats, price } = payload;

  const result = await pool.query(
    `INSERT INTO events
      (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8) RETURNING *`,
    [title, description, category, date, location, total_seats, price, user.id],
  );

  return result.rows[0];
};

const list = async (search: unknown) => {
  let sql = "SELECT * FROM events ORDER BY created_at DESC";
  let params: string[] = [];

  if (search) {
    sql = "SELECT * FROM events WHERE title ILIKE $1 OR description ILIKE $1 ORDER BY created_at DESC";
    params = [`%${search}%`];
  }

  const result = await pool.query(sql, params);
  return result.rows;
};

const get = async (id: unknown) => {
  const result = await pool.query(
    `SELECT e.*, json_build_object('id', u.id, 'name', u.name, 'email', u.email) AS organizer
     FROM events e JOIN users u ON u.id = e.organizer_id WHERE e.id = $1`,
    [id],
  );

  if (!result.rows[0]) throw new Error("Event not found");
  return result.rows[0];
};

const update = async (id: unknown, payload: Record<string, unknown>, user: AuthUser) => {
  const { title, description, category, date, location, total_seats, price } = payload;

  const event = await pool.query("SELECT * FROM events WHERE id = $1", [id]);

  if (!event.rows[0]) throw new Error("Event not found");
  if (user.role !== "organizer" || event.rows[0].organizer_id !== user.id) throw new Error("Permission denied");

  let availableSeats = event.rows[0].available_seats;

  if (total_seats !== undefined) {
    const bookings = await pool.query(
      "SELECT COALESCE(SUM(tickets_booked), 0) AS sold FROM bookings WHERE event_id = $1 AND status = 'confirmed'",
      [id],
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
    [title ?? null, description ?? null, category ?? null, date ?? null,
      location ?? null, total_seats ?? null, price ?? null, availableSeats, id],
  );

  return result.rows[0];
};

const remove = async (id: unknown, user: AuthUser) => {
  const event = await pool.query("SELECT * FROM events WHERE id = $1", [id]);

  if (!event.rows[0]) throw new Error("Event not found");
  if (user.role !== "organizer" || event.rows[0].organizer_id !== user.id) throw new Error("Permission denied");

  const bookings = await pool.query(
    "SELECT id FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1",
    [id],
  );

  if (bookings.rows[0]) throw new Error("Event has confirmed bookings");

  await pool.query("DELETE FROM events WHERE id = $1", [id]);
  return null;
};

export const eventService = {
  create,
  list,
  get,
  update,
  remove,
};

