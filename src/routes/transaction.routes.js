const authMiddleware = require('../middleware/auth.middleware');
const transactionController = require('../controllers/transaction.controller');
const router = require('express').Router();


/**
 * -POST /api/transaction
 * -Create a new transaction
*/

router.post("/",authMiddleware.authMiddleware,transactionController.createTransaction)
/**
 * - POST /api/transaction/system/initialFunds
*/
router.post("/system/initialFunds",authMiddleware.authSystemUserMiddleware,transactionController.createInitialFundsTransaction)


module.exports = router;