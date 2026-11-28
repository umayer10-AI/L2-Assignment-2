import { pool } from "../../db";

const create = async (payload: { event_id: number; tickets_booked: number },
  userId: number,
) => {
  
  const { event_id, tickets_booked } = payload || {};
    const event = await pool.query(
      "SELECT * FROM events WHERE id = $1",
      [event_id],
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
      [tickets_booked, event_id],
    );

    const result = await pool.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
     VALUES ($1, $2, $3, $3::integer::numeric * $4::numeric)
     RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [event_id, userId, tickets_booked, event.rows[0].price],
    );

    return result.rows[0];
};

const list = async (userId: number) => {
  const result = await pool.query(
    `SELECT b.id, json_build_object('id', e.id, 'title', e.title, 'date', e.date, 'location', e.location) AS event,
       b.tickets_booked, b.total_price, b.status, b.created_at
     FROM bookings b JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1 ORDER BY b.created_at DESC`,
    [userId],
  );

  return result.rows;
};

const cancel = async (id: string, userId: number) => {
  const booking = await pool.query("SELECT * FROM bookings WHERE id = $1", [
    id,
  ]);

  if (!booking.rows[0]) throw new Error("Booking not found");
  if (booking.rows[0].attendee_id !== userId)
    throw new Error("Permission denied");
  if (booking.rows[0].status === "cancelled")
    throw new Error("Booking already cancelled");

  const result = await pool.query(
    `UPDATE bookings SET status = 'cancelled', updated_at = NOW()
     WHERE id = $1 RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
    [id],
  );

  await pool.query(
    "UPDATE events SET available_seats = available_seats + $1, updated_at = NOW() WHERE id = $2",
    [booking.rows[0].tickets_booked, booking.rows[0].event_id],
  );

  return result.rows[0];
};

export const bookingService = {
  create,
  list,
  cancel,
};
