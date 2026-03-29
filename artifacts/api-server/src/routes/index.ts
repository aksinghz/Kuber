import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import companiesRouter from "./companies";
import contactsRouter from "./contacts";
import leadsRouter from "./leads";
import aiLeadsRouter from "./ai-leads";
import productsRouter from "./products";
import inventoryRouter from "./inventory";
import salesRouter from "./sales";
import purchasesRouter from "./purchases";
import expensesRouter from "./expenses";
import employeesRouter from "./employees";
import dashboardRouter from "./dashboard";
import usersRouter from "./users";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(companiesRouter);
router.use(contactsRouter);
router.use(leadsRouter);
router.use(aiLeadsRouter);
router.use(productsRouter);
router.use(inventoryRouter);
router.use(salesRouter);
router.use(purchasesRouter);
router.use(expensesRouter);
router.use(employeesRouter);
router.use(dashboardRouter);
router.use(usersRouter);

export default router;
