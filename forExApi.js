const forExBaseURL = "https://api.frankfurter.dev/v1";

const saved = {};

// Rates for one base currency: { date, rates: { INR: 92.89, ... } }
const getRates = async(base) => {
    if (!saved[base]) {
        const response = await fetch(`${forExBaseURL}/latest?base=${encodeURIComponent(base)}`);
        if (!response.ok) throw new Error(`Rates request failed: ${response.status}`);
        const { date, rates } = await response.json();
        saved[base] = { date, rates: { ...rates, [base]: 1 } };
    }
    return saved[base];
};

export { getRates };
