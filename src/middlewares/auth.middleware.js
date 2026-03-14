import JwtService from "../services/jwt.service";
import {BadTokenError} from "../utils/ApiError"

const authMiddleware = async (req, res, next) => {
  try {
    if (process.env.SERVER_JWT === "false") {
        const userId = req.headers['x-user-id'];
        console.log(req.headers);
        if (userId) req.userId = parseInt(userId);
        return next();
    }

    const token = JwtService.jwtGetToken(req);

    const decoded = JwtService.jwtVerify(token);

    req.userId = decoded;

    return next();
  } catch (error) {
    next(new BadTokenError())
  }
};

export default authMiddleware;
