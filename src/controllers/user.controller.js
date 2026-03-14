import * as Yup from "yup";
import { Op } from "sequelize";
import User from "../models/User";
import Balance from "../models/Balance";
import { BadRequestError, NotFoundError, ValidationError } from "../utils/ApiError";

const VALID_CURRENCIES = ["INR", "USD", "EUR"];

const userController = {
  profile: async (req, res, next) => {
    try {
      console.log(req.userId);
      const user = await User.findByPk(req.userId, {
        attributes: { exclude: ["password_hash"] },
      });
      if (!user) throw new NotFoundError("User not found");
      return res.status(200).json(user);
    } catch (error) {
      next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const schema = Yup.object().shape({
        email: Yup.string().email(),
        currency: Yup.string().oneOf(VALID_CURRENCIES),
      });

      if (!(await schema.isValid(req.body))) throw new ValidationError();

      const user = await User.findByPk(req.userId);
      if (!user) throw new NotFoundError("User not found");

      if (req.body.email && req.body.email !== user.email) {
        const emailTaken = await User.findOne({ where: { email: req.body.email } });
        if (emailTaken) throw new BadRequestError("Email already in use");
      }

      await user.update(req.body);

      const { password_hash, ...userData } = user.toJSON();
      return res.status(200).json(userData);
    } catch (error) {
      next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      const { id } = req.params;

      const user = await User.findByPk(id);
      if (!user) throw new NotFoundError("User not found");

      const pendingBalance = await Balance.findOne({
        where: {
          [Op.or]: [{ owerId: id }, { owedToId: id }],
        },
      });

      if (pendingBalance) {
        throw new BadRequestError("Cannot delete account with pending balances. Settle all balances first.");
      }

      await user.update({ email: null });
      await user.destroy();
      return res.status(200).json({ msg: "Account deleted successfully" });
    } catch (error) {
      next(error);
    }
  },
};

export default userController;
