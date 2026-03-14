import * as Yup from "yup";
import Expense from "../models/Expense";
import ExpenseMember from "../models/ExpenseMember";
import User from "../models/User";
import currencyService from "../services/currency.service";
import balanceService from "../services/balance.service";
import {
  BadRequestError,
  NotFoundError,
  ValidationError,
} from "../utils/ApiError";

const formatExpense = async (expense, userId) => {
  const requestingUser = await User.findByPk(userId);
  const displayCurrency = requestingUser ? requestingUser.currency : "INR";

  const data = expense.toJSON();
  data.amount = currencyService.fromINR(parseFloat(data.amountInINR), displayCurrency);
  data.currency = displayCurrency;
  delete data.amountInINR;
  delete data.paidBy;
  data.members = data.members.map((m) => ({
    userId: m.userId,
    share: currencyService.fromINR(parseFloat(m.shareInINR), displayCurrency),
    user: m.user ? { name: m.user.name, email: m.user.email } : null,
  }));

  return data;
};

const expenseInclude = [
  { model: ExpenseMember, as: "members", include: [{ model: User, as: "user", attributes: ["id", "name", "email"] }] },
  { model: User, as: "paidBy", attributes: ["id", "name", "email"] },
];

const expenseController = {
  add: async (req, res, next) => {
    try {
      const { name, amount, currency, date, paidById, splitType, members } = req.body;

      const schema = Yup.object().shape({
        name: Yup.string().required(),
        amount: Yup.number().positive().required(),
        currency: Yup.string().oneOf(["INR", "USD", "EUR"]).required(),
        date: Yup.string().required(),
        paidById: Yup.number().integer().required(),
        splitType: Yup.string().oneOf(["EQUAL", "CUSTOM"]).required(),
        members: Yup.array().min(1).required(),
      });

      if (!(await schema.isValid(req.body))) throw new ValidationError();

      const amountInINR = currencyService.toINR(amount, currency);

      let memberShares = [];

      if (splitType === "EQUAL") {
        const share = parseFloat((amountInINR / members.length).toFixed(2));
        memberShares = members.map((userId) => ({ userId, shareInINR: share }));
      } else {
        const totalShare = members.reduce((sum, m) => sum + m.share, 0);
        const totalShareInINR = currencyService.toINR(totalShare, currency);

        if (Math.abs(totalShareInINR - amountInINR) > 0.5) {
          throw new BadRequestError("Member shares do not sum to total amount");
        }

        memberShares = members.map((m) => ({
          userId: m.userId,
          shareInINR: currencyService.toINR(m.share, currency),
        }));
      }

      const payerInMembers = memberShares.some((m) => m.userId === paidById);
      if (!payerInMembers) {
        memberShares.push({ userId: paidById, shareInINR: 0 });
      }

      const expense = await Expense.create({ name, amountInINR, date, paidById, splitType });

      await ExpenseMember.bulkCreate(
        memberShares.map((m) => ({ expenseId: expense.id, ...m }))
      );

      for (const member of memberShares) {
        if (member.userId !== paidById) {
          await balanceService.updateBalance(member.userId, paidById, member.shareInINR);
        }
      }

      const result = await Expense.findByPk(expense.id, { include: expenseInclude });
      return res.status(201).json(await formatExpense(result, req.userId));
    } catch (error) {
      next(error);
    }
  },

  get: async (req, res, next) => {
    try {
      const { id } = req.params;

      const expense = await Expense.findByPk(id, { include: expenseInclude });
      if (!expense) throw new NotFoundError("Expense not found");

      return res.status(200).json(await formatExpense(expense, req.userId));
    } catch (error) {
      next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { name, amount, currency, date, paidById, splitType, members } = req.body;

      const schema = Yup.object().shape({
        name: Yup.string().required(),
        amount: Yup.number().positive().required(),
        currency: Yup.string().oneOf(["INR", "USD", "EUR"]).required(),
        date: Yup.string().required(),
        paidById: Yup.number().integer().required(),
        splitType: Yup.string().oneOf(["EQUAL", "CUSTOM"]).required(),
        members: Yup.array().min(1).required(),
      });

      if (!(await schema.isValid(req.body))) throw new ValidationError();

      const expense = await Expense.findByPk(id, {
        include: [{ model: ExpenseMember, as: "members" }],
      });

      if (!expense) throw new NotFoundError("Expense not found");

      for (const member of expense.members) {
        if (member.userId !== expense.paidById) {
          await balanceService.reverseBalance(
            member.userId,
            expense.paidById,
            parseFloat(member.shareInINR)
          );
        }
      }

      await ExpenseMember.destroy({ where: { expenseId: id } });

      const amountInINR = currencyService.toINR(amount, currency);
      let memberShares = [];

      if (splitType === "EQUAL") {
        const share = parseFloat((amountInINR / members.length).toFixed(2));
        memberShares = members.map((userId) => ({ userId, shareInINR: share }));
      } else {
        memberShares = members.map((m) => ({
          userId: m.userId,
          shareInINR: currencyService.toINR(m.share, currency),
        }));
      }

      await expense.update({ name, amountInINR, date, paidById, splitType });

      await ExpenseMember.bulkCreate(
        memberShares.map((m) => ({ expenseId: expense.id, ...m }))
      );

      for (const member of memberShares) {
        if (member.userId !== paidById) {
          await balanceService.updateBalance(member.userId, paidById, member.shareInINR);
        }
      }

      const result = await Expense.findByPk(id, { include: expenseInclude });
      return res.status(200).json(await formatExpense(result, req.userId));
    } catch (error) {
      next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      const { id } = req.params;

      const expense = await Expense.findByPk(id, {
        include: [{ model: ExpenseMember, as: "members" }],
      });

      if (!expense) throw new NotFoundError("Expense not found");

      for (const member of expense.members) {
        if (member.userId !== expense.paidById) {
          await balanceService.reverseBalance(
            member.userId,
            expense.paidById,
            parseFloat(member.shareInINR)
          );
        }
      }

      await ExpenseMember.destroy({ where: { expenseId: id } });
      await expense.destroy();

      return res.status(200).json({ msg: "Expense deleted successfully" });
    } catch (error) {
      next(error);
    }
  },
};

export default expenseController;
