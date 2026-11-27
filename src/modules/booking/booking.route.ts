import { Router } from "express";
import auth from "../../middleware/auth";
import { bookingController } from "./booking.controller";

const router = Router();


router.use(auth());
router.post("/",bookingController.create);
router.get("/",bookingController.list);
router.patch("/:id/cancel",bookingController.cancel);


export const bookingRoute = router;

