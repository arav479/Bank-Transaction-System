const router = require('express').Router();
const accountController = require("../controllers/accounts.controller.js")
const authMiddleware = require("../middleware/auth.middleware")


/**
 * -POST /api/accounts/
 * - create new account
 * -protected route
*/

router.post("/",authMiddleware.authMiddleware)
router.post("/create",authMiddleware.authMiddleware,accountController.createAccountController)
module.exports = router;