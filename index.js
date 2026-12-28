import { getRates } from "./forExApi.js";

const HISTORY_KEY = "exchange-rates.history";
const HISTORY_SIZE = 5;

const $ = (id) => document.querySelector(id);
const baseCurrency = $("#baseCurrency");
const quoteCurrency = $("#quoteCurrency");
const baseValue = $("#baseCurrencyValue");
const quoteValue = $("#quoteCurrencyValue");

const names = new Intl.DisplayNames(["en"], { type: "currency" });
let rate = null;
let latest = 0;

const readHistory = () => {
    try {
        const list = JSON.parse(localStorage.getItem(HISTORY_KEY));
        return Array.isArray(list) ? list.filter((pair) => /^[A-Z]{3}-[A-Z]{3}$/.test(pair)) : [];
    } catch (e) {
        return [];
    }
};

const saveHistory = (pair) => {
    const list = [pair, ...readHistory().filter((p) => p !== pair)].slice(0, HISTORY_SIZE);
    try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
    } catch (e) {
        // storage is off, history just isn't kept
    }
    return list;
};

// Two decimals, or more when the amount is under 1
const tidy = (amount) => {
    if (!Number.isFinite(amount)) return "";
    return String(Number(amount >= 1 ? amount.toFixed(2) : amount.toPrecision(4)));
};

const fillQuote = () => {
    quoteValue.value = rate === null || baseValue.value === "" ? "" : tidy(baseValue.value * rate);
};

const fillBase = () => {
    baseValue.value = rate === null || quoteValue.value === "" ? "" : tidy(quoteValue.value / rate);
};

const showError = (text) => {
    $("#error").textContent = text;
    $("#error").hidden = !text;
};

const showHistory = (list, current) => {
    const others = list.filter((pair) => pair !== current);
    $("#recent").hidden = others.length === 0;
    $("#history").replaceChildren(...others.map((pair) => {
        const [from, to] = pair.split("-");
        const item = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = `${from} to ${to}`;
        button.addEventListener("click", () => {
            baseCurrency.value = from;
            quoteCurrency.value = to;
            loadPair();
        });
        item.append(button);
        return item;
    }));
};

const loadPair = async() => {
    const from = baseCurrency.value;
    const to = quoteCurrency.value;
    const turn = ++latest;
    showError("");
    try {
        const { date, rates } = await getRates(from);
        if (turn !== latest) return; // a newer choice was made meanwhile
        rate = rates[to];
        fillQuote();
        const day = new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
        $("#rate").textContent = `1 ${from} = ${Number(rate.toPrecision(6))} ${to} on ${day}`;
        if (from !== to) showHistory(saveHistory(`${from}-${to}`), `${from}-${to}`);
    } catch (e) {
        if (turn !== latest) return;
        rate = null;
        quoteValue.value = "";
        $("#rate").textContent = "";
        showError("Rates could not be loaded. Check your internet connection and choose a currency again.");
    }
};

const fillCurrencies = (codes) => {
    for (const select of [baseCurrency, quoteCurrency]) {
        select.replaceChildren(...codes.map((code) => new Option(`${code} – ${names.of(code)}`, code)));
    }
};

baseCurrency.addEventListener("change", loadPair);
quoteCurrency.addEventListener("change", loadPair);
baseValue.addEventListener("input", fillQuote);
quoteValue.addEventListener("input", fillBase);
$("#converter").addEventListener("submit", (e) => e.preventDefault());
$("#swap").addEventListener("click", () => {
    [baseCurrency.value, quoteCurrency.value] = [quoteCurrency.value, baseCurrency.value];
    loadPair();
});

const start = async() => {
    const [from, to] = (readHistory()[0] || "USD-INR").split("-");
    try {
        const { rates } = await getRates("USD");
        const codes = Object.keys(rates).sort();
        fillCurrencies(codes);
        baseCurrency.value = codes.includes(from) ? from : "USD";
        quoteCurrency.value = codes.includes(to) ? to : "INR";
        await loadPair();
    } catch (e) {
        $("#rate").textContent = "";
        showError("Rates could not be loaded. Check your internet connection and reload the page.");
    }
};

start();
