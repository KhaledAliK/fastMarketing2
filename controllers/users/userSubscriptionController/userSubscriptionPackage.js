const asyncHandler = require("express-async-handler");
const prisma = require("../../../config/prisma");
const httpStatusText = require("../../../utils/httpStatusText");

/**
 * @method POST
 * @route ~api/user-subscription/:packageId
 * @desc Subscribe user to any package
 */
module.exports.subscribeToPackageCtrl = asyncHandler(async (req, res) => {
  const userId = req.user?.id;
  const { packageId } = req.params;

  const user = await prisma.regularUser.findUnique({ where: { id: userId } });
  if (!user)
    return res
      .status(404)
      .json({ status: httpStatusText.FAIL, message: "User not found" });

  const subscriptionPackage = await prisma.subscriptionPackage.findUnique({
    where: { id: packageId },
  });
  if (!subscriptionPackage)
    return res
      .status(404)
      .json({ status: httpStatusText.FAIL, message: "Package not found" });

  const startDate = new Date();
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + subscriptionPackage.durationInDays);

  const activeSub = await prisma.userSubscription.upsert({
    where: { id: user.id },
    update: {
      packageId: packageId,
      startDate,
      expiresAt: endDate,
      endDate,
      isActive: true,
    },
    create: {
      id: user.id,
      packageId,
      startDate,
      expiresAt: endDate,
      endDate,
      isActive: true,
    },
  });

  await prisma.subscriptionHistory.create({
    data: { userId: user.id, packageId, startDate, endDate },
  });

  if (user.role === "REGULAR_USER") {
    await prisma.regularUser.update({
      where: { id: user.id },
      data: { role: "SUBSCRIPTION_USER" },
    });
  }

  res.status(201).json({
    status: httpStatusText.SUCCESS,
    message: "User subscribed successfully",
    subscription: activeSub,
  });
});

/**
 * @method POST
 * @route ~api/user-subscription/:packageId
 * @desc Renew subscribe user to any package
 */
module.exports.renewSubscriptionCtrl = asyncHandler(async (req, res) => {
  const userId = req.user?.id;
  const { packageId } = req.params;

  const activeSub = await prisma.userSubscription.findUnique({
    where: { id: userId },
  });
  if (!activeSub)
    return res.status(404).json({
      status: httpStatusText.FAIL,
      message: "No active subscription found",
    });

  const subscriptionPackage = await prisma.subscriptionPackage.findUnique({
    where: { id: packageId },
  });
  if (!subscriptionPackage)
    return res
      .status(404)
      .json({ status: httpStatusText.FAIL, message: "Package not found" });

  const newStart = new Date();
  const newEnd = new Date();
  newEnd.setDate(newEnd.getDate() + subscriptionPackage.durationInDays);

  await prisma.userSubscription.update({
    where: { id: userId },
    data: {
      packageId,
      startDate: newStart,
      expiresAt: newEnd,
      endDate: newEnd,
      isActive: true,
    },
  });

  await prisma.subscriptionHistory.create({
    data: { userId, packageId, startDate: newStart, endDate: newEnd },
  });

  res.status(200).json({
    status: httpStatusText.SUCCESS,
    message: "Subscription renewed successfully",
  });
});

/**
 * @method GET
 * @route ~api/user-subscriptions
 * @desc Get all user subscriptions
 */
module.exports.getUserSubscriptionsHistoryCtrl = asyncHandler(
  async (req, res) => {
    const userId = req.user?.id;

    const history = await prisma.subscriptionHistory.findMany({
      where: { userId },
      include: { package: true },
      orderBy: { createdAt: "desc" },
    });

    if (history.length === 0)
      return res.status(404).json({
        status: httpStatusText.FAIL,
        message: "No subscription history found",
      });

    res.status(200).json({ status: httpStatusText.SUCCESS, data: history });
  }
);
