const router = require("express").Router();
const {
  createUserSubscriptionCtrl,
  getSubscriptionsStatisticsCtrl,
  getEarningsStatisticsCtrl,
} = require("../../controllers/users/userSubscriptionController/userSubscriptionController");
const {
  subscribeToPackageCtrl,
  renewSubscriptionCtrl,
  getUserSubscriptionsHistoryCtrl,
} = require("../../controllers/users/userSubscriptionController/userSubscriptionPackage");
const {
  verifySuperAdmin,
  authenticateUser,
} = require("../../middlewares/authMiddleware");

router.post("/create", createUserSubscriptionCtrl);
router.get(
  "/get-subscriptions-statistics",
  verifySuperAdmin,
  getSubscriptionsStatisticsCtrl
);
router.get("/earnings-statistics", verifySuperAdmin, getEarningsStatisticsCtrl);
router.post("/subscribe/:packageId", authenticateUser, subscribeToPackageCtrl);
router.post("/renew/:packageId", authenticateUser, renewSubscriptionCtrl);
router.get("/history", authenticateUser, getUserSubscriptionsHistoryCtrl);
module.exports = router;
