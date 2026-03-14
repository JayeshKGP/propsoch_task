import * as Yup from "yup";
import User from "../models/User";
import JwtService from "../services/jwt.service";
import { BadRequestError, UnauthorizedError, ValidationError } from "../utils/ApiError";

const VALID_CURRENCIES = ["INR", "USD", "EUR"];

const authController = {
  register: async (req, res, next) => {
    try {
      const schema = Yup.object().shape({
        name: Yup.string().required(),
        email: Yup.string().email().required(),
        password: Yup.string().required().min(6),
        currency: Yup.string().oneOf(VALID_CURRENCIES).default("INR"),
      });

      if (!(await schema.isValid(req.body))) throw new ValidationError();

      const userExists = await User.findOne({ where: { email: req.body.email } });
      if (userExists) throw new BadRequestError("Email already in use");

      const user = await User.create(req.body);

      const { password_hash, password, ...userData } = user.toJSON();
      return res.status(201).json(userData);
    } catch (error) {
      next(error);
    }
  },

  login: async (req, res, next) => {
    try {
      const schema = Yup.object().shape({
        email: Yup.string().email().required(),
        password: Yup.string().required(),
      });

      if (!(await schema.isValid(req.body))) throw new ValidationError();

      const user = await User.findOne({ where: { email: req.body.email } });
      if (!user) throw new BadRequestError("Invalid credentials");

      if (!(await user.checkPassword(req.body.password))) throw new UnauthorizedError();

      const { password_hash, ...userData } = user.toJSON();
      return res.status(200).json({ user: userData });
    } catch (error) {
      next(error);
    }
  },
};

export default authController;
