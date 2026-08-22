import { Router, type IRouter } from "express";
import { z } from "zod";
import { validateBody } from "../middlewares/validate";
import { toPublicUser, usersService } from "../services/users";

const setupSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "Add your first name.")
    .max(80, "First name is too long."),
  lastName: z
    .string()
    .trim()
    .min(1, "Add your last name.")
    .max(80, "Last name is too long."),
  gender: z.enum(["female", "male", "other"], {
    message: "Choose a gender.",
  }),
});

const router: IRouter = Router();

router.get("/me", (req, res) => {
  const user = req.user;
  if (!user) {
    res.status(401).json({ success: false, message: "Not authenticated" });
    return;
  }

  res.json({
    success: true,
    data: toPublicUser(user),
  });
});

router.post("/me/setup", validateBody(setupSchema), async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, message: "Not authenticated" });
      return;
    }

    const updated = await usersService.completeSetup(user.id, req.body);
    res.json({
      success: true,
      data: toPublicUser(updated),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
