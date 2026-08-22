import { Router, type IRouter } from "express";
import { privyAuth } from "../middlewares/privyAuth";
import healthRouter from "./health";
import keeperRouter from "./keeper";
import meRouter from "./me";
import tokensRouter from "./tokens";
import usersRouter from "./users";
import auditRouter from "./audit";
import fxRouter from "./fx";
import walletRouter from "./wallet";

const router: IRouter = Router();

router.use(healthRouter);
router.use(keeperRouter);
router.use(fxRouter);
router.use(privyAuth);
router.use(meRouter);
router.use(tokensRouter);
router.use(usersRouter);
router.use(auditRouter);
router.use(walletRouter);

export default router;
