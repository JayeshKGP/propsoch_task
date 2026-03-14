const RATES_TO_INR = {
  INR: 1,
  USD: 83,
  EUR: 90,
};

const currencyService = {
  toINR: (amount, currency) => {
    const rate = RATES_TO_INR[currency];
    if (!rate) throw new Error(`Unsupported currency: ${currency}`);
    return parseFloat((amount * rate).toFixed(2));
  },

  fromINR: (amountInINR, currency) => {
    const rate = RATES_TO_INR[currency];
    if (!rate) throw new Error(`Unsupported currency: ${currency}`);
    return parseFloat((amountInINR / rate).toFixed(2));
  },
};

export default currencyService;
