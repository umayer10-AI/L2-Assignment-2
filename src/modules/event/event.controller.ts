import type { Request, Response } from "express";
import { eventService } from "./event.service";


const create = async (req: Request, res: Response) => {

  const data = await eventService.create(req.body, req.user!);

  res.status(201).json({ 
    success: true, 
    message: "Event created successfully", 
    data 
  });
};


const list = async (req: Request, res: Response) => {

  const data = await eventService.list(req.query.search);

  res.json({ 
    success: true, 
    message: "Events retrieved successfully", 
    data 
  });
};


const get = async (req: Request, res: Response) => {

  const data = await eventService.get(req.params.id);

  res.json({ 
    success: true, 
    message: "Event retrieved successfully", 
    data 
  });
};


const update = async (req: Request, res: Response) => {

  const data = await eventService.update(
    req.params.id,
    req.body || {},
    req.user!,
  );

  res.json({ 
    success: true, 
    message: "Event updated successfully", 
    data 
  });
};


const remove = async (req: Request, res: Response) => {

  const data = await eventService.remove(req.params.id, req.user!);
  
  res.json({ 
    success: true, 
    message: "Event deleted successfully", 
    data 
  });
};


export const eventController = { 
  create, 
  list, 
  get, 
  update, 
  remove 
};
