import type { Request, Response } from "express";
import { bookingService } from "./booking.service";

const create = async (req: Request, res: Response) => {
  const data = await bookingService.create(req.body, req.user!.id);

  res.status(201).json(
    { success: true, 
      message: "Tickets booked successfully", 
      data
    });
};


const list = async (req: Request, res: Response) => {

  const data = await bookingService.list(req.user!.id);

  res.json(
    { success: true, 
      message: "Bookings retrieved successfully", 
      data 
    });
};


const cancel = async (req: Request, res: Response) => {

  const data = await bookingService.cancel(
    req.params.id as string,
    req.user!.id,
  );

  res.json({ 
    success: true, 
    message: "Booking cancelled successfully", 
    data 
  });
};
export const bookingController = { 
  create, 
  list, 
  cancel 
};
