const router = require('express').Router();
const accountController = require("../controllers/accounts.controller.js")
const authMiddleware = require("../middleware/auth.middleware")


/**
 * POST /api/account/
 * Create a new account for the authenticated user.
 */
router.post("/", authMiddleware.authMiddleware, accountController.createAccountController)
/**
 * GET /api/account/accounts
 * Return all the accounts of the particular user
 */
router.get("/accounts",authMiddleware.authMiddleware, accountController.getAllUserAccountsController)
module.exports = router;
