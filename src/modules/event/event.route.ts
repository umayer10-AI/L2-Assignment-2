import { Router } from "express";
import auth from "../../middleware/auth";
import { eventController } from "./event.controller";


const router = Router();


router.post("/",auth("organizer"),eventController.create);
router.get("/",eventController.list);
router.get("/:id",eventController.get);
router.patch("/:id",auth(),eventController.update);
router.delete("/:id",auth(),eventController.remove);


export const eventRoute = router;

