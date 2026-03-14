import { Op } from "sequelize";
import Balance from "../models/Balance";

const balanceService = {
  updateBalance: async (owerId, owedToId, amountInINR) => {
    if (owerId === owedToId) return;
    if (amountInINR <= 0) return;

    const existing = await Balance.findOne({
      where: {
        [Op.or]: [
          { owerId, owedToId },
          { owerId: owedToId, owedToId: owerId },
        ],
      },
    });

    if (!existing) {
      await Balance.create({ owerId, owedToId, amountInINR });
      return;
    }

    const existingAmount = parseFloat(existing.amountInINR);

    if (existing.owerId === owerId) {
      await existing.update({
        amountInINR: parseFloat((existingAmount + amountInINR).toFixed(2)),
      });
    } else {
      const netAmount = parseFloat((existingAmount - amountInINR).toFixed(2));

      if (Math.abs(netAmount) < 0.01) {
        await existing.destroy();
      } else if (netAmount < 0) {
        await existing.update({
          owerId,
          owedToId: existing.owerId,
          amountInINR: parseFloat(Math.abs(netAmount).toFixed(2)),
        });
      } else {
        await existing.update({ amountInINR: netAmount });
      }
    }
  },

  reverseBalance: async (owerId, owedToId, amountInINR) => {
    await balanceService.updateBalance(owedToId, owerId, amountInINR);
  },
};

export default balanceService;
