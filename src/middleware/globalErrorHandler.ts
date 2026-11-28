import type { ErrorRequestHandler } from "express";

const globalErrorHandler: ErrorRequestHandler = (
  error: any,
  req,
  res,
  _next,
) => {
  if (error instanceof Error) {
    if (
      error.message === "Event not found" ||
      error.message === "Booking not found"
    ) {
      res.status(404).json({ success: false, message: error.message });
      return;
    }
    if (
      error.message === "You cannot book your own event" ||
      error.message === "Permission denied"
    ) {
      res.status(403).json({ success: false, message: error.message });
      return;
    }
    if (error.message === "Booking already cancelled") {
      res.status(409).json({ success: false, message: error.message });
      return;
    }
    if (
      error.message === "Event has already started" ||
      error.message === "Insufficient available seats for this event" ||
      error.message === "Event has confirmed bookings" ||
      error.message ===
        "Total seats cannot be lower than confirmed tickets sold"
    ) {
      res.status(400).json({ success: false, message: error.message });
      return;
    }
  }
  if (error instanceof Error && error.message === "Invalid email or password") {
    res.status(401).json({ success: false, message: error.message });
    return;
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  ) {
    res
      .status(409)
      .json({ success: false, message: "Email already registered" });
    return;
  }
  if (
    error instanceof Error &&
    "statusCode" in error &&
    typeof error.statusCode === "number"
  ) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...("errors" in error ? { errors: error.errors } : {}),
    });
    return;
  }
  if (
    error instanceof SyntaxError &&
    "status" in error &&
    error.status === 400
  ) {
    res.status(400).json({
      success: false,
      message: "Validation Error",
      errors: [{ field: "body", message: "Invalid JSON" }],
    });
    return;
  }
  console.error("Unhandled request error:", error);
  res.status(500).json({ success: false, message: "Internal server error" });
};

export default globalErrorHandler;
