import { Op } from "sequelize";
import Balance from "../models/Balance";
import User from "../models/User";
import currencyService from "../services/currency.service";
import { NotFoundError } from "../utils/ApiError";

const balanceController = {
  getAll: async (req, res, next) => {
    try {
      const userId = req.userId;

      const user = await User.findByPk(userId, {
        attributes: { exclude: ["password_hash"] },
      });
      if (!user) throw new NotFoundError("User not found");

      const balances = await Balance.findAll({
        where: {
          [Op.or]: [{ owerId: userId }, { owedToId: userId }],
        },
        include: [
          { model: User, as: "ower", attributes: ["id", "name", "email"] },
          { model: User, as: "owedTo", attributes: ["id", "name", "email"] },
        ],
      });

      const displayCurrency = user.currency;

      const result = balances.map((b) => {
        const balance = b.toJSON();
        const convertedAmount = currencyService.fromINR(
          parseFloat(balance.amountInINR),
          displayCurrency
        );

        if (balance.owerId === userId) {
          return {
            type: "YOU_OWE",
            otherUser: balance.owedTo,
            amount: convertedAmount,
            currency: displayCurrency,
          };
        } else {
          return {
            type: "OWED_TO_YOU",
            otherUser: balance.ower,
            amount: convertedAmount,
            currency: displayCurrency,
          };
        }
      });

      return res.status(200).json({
        userId,
        currency: displayCurrency,
        balances: result,
      });
    } catch (error) {
      next(error);
    }
  },
};

export default balanceController;
