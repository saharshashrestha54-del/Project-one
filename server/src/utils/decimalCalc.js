

const Decimal = require('decimal.js');
const logger = require('./logger');

Decimal.set({
  precision: 28,      
  rounding: Decimal.ROUND_HALF_UP,
  toExpNeg: -7,
  toExpPos: 21
});

function toDecimal(value, fieldName = 'value') {
  try {
    if (value instanceof Decimal) {
      return value;
    }
    
    if (typeof value === 'string' || typeof value === 'number') {
      const dec = new Decimal(value);
      if (dec.isNaN()) {
        logger.warn(`Invalid decimal value for ${fieldName}`, { value, fieldName });
        return null;
      }
      return dec;
    }
    
    logger.warn(`Cannot convert ${fieldName} to Decimal: invalid type`, { value, type: typeof value, fieldName });
    return null;
  } catch (err) {
    logger.error(`Error converting ${fieldName} to Decimal`, { value, fieldName, error: err.message });
    return null;
  }
}

function add(a, b) {
  const decA = toDecimal(a, 'value_a');
  const decB = toDecimal(b, 'value_b');
  
  if (!decA || !decB) {
    return new Decimal(0);
  }
  
  return decA.plus(decB);
}

function subtract(a, b) {
  const decA = toDecimal(a, 'value_a');
  const decB = toDecimal(b, 'value_b');
  
  if (!decA || !decB) {
    return new Decimal(0);
  }
  
  return decA.minus(decB);
}

function multiply(a, b) {
  const decA = toDecimal(a, 'multiplier');
  const decB = toDecimal(b, 'multiplicand');
  
  if (!decA || !decB) {
    return new Decimal(0);
  }
  
  return decA.times(decB);
}

function divide(a, b, scale = 2) {
  const decA = toDecimal(a, 'dividend');
  const decB = toDecimal(b, 'divisor');
  
  if (!decA || !decB) {
    return new Decimal(0);
  }
  
  if (decB.isZero()) {
    logger.warn('Attempted division by zero');
    return new Decimal(0);
  }
  
  return decA.dividedBy(decB).toDecimalPlaces(scale);
}

function percentage(value, percentageRate, scale = 2) {
  const decValue = toDecimal(value, 'value');
  const decPercent = toDecimal(percentageRate, 'percentage');
  
  if (!decValue || !decPercent) {
    return new Decimal(0);
  }
  
  return decValue.times(decPercent).dividedBy(100).toDecimalPlaces(scale);
}

function round(value, places = 2) {
  const dec = toDecimal(value, 'value');
  if (!dec) {
    return new Decimal(0);
  }
  return dec.toDecimalPlaces(places);
}

function toNumber(decimal, places = 2) {
  if (!(decimal instanceof Decimal)) {
    return Number(decimal) || 0;
  }
  return parseFloat(decimal.toDecimalPlaces(places).toString());
}

function sum(values = [], scale = 2) {
  if (!Array.isArray(values)) {
    return new Decimal(0);
  }
  
  return values.reduce((acc, val) => {
    const dec = toDecimal(val, 'array_item');
    return acc.plus(dec || 0);
  }, new Decimal(0)).toDecimalPlaces(scale);
}

function isNonNegative(value, fieldName = 'value') {
  const dec = toDecimal(value, fieldName);
  if (!dec) {
    return false;
  }
  return !dec.isNegative();
}

function compare(a, b) {
  const decA = toDecimal(a, 'value_a');
  const decB = toDecimal(b, 'value_b');
  
  if (!decA || !decB) {
    return 0;
  }
  
  return decA.comparedTo(decB);
}

module.exports = {
  Decimal,
  toDecimal,
  add,
  subtract,
  multiply,
  divide,
  percentage,
  round,
  toNumber,
  sum,
  isNonNegative,
  compare
};
