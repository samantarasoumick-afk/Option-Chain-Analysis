# Trading Strategies Reference Guide

## Overview

This guide explains the trading strategies that the Zerodha MCP server can identify and analyze. Each strategy has specific market conditions it works best in and associated risk/reward profiles.

## Directional Strategies

### 1. Bull Call Spread
**Best For**: Moderately bullish outlook with limited capital

**Setup**:
- BUY Call at lower strike
- SELL Call at higher strike
- Both same expiry

**Example**:
```json
{
  "underlyingPrice": 21500,
  "longCall": 21500,
  "longCallPrice": 150,
  "shortCall": 21600,
  "shortCallPrice": 50,
  "netDebit": 100
}
```

**Risk & Reward**:
- Max Profit: Difference between strikes - net debit = (100 - 100) = 0
- Max Loss: Net debit paid = 100
- Breakeven: Long strike + net debit = 21500 + 100 = 21600

**When to Use**:
- ✅ Bullish market outlook
- ✅ Want to reduce cost vs. buying call alone
- ✅ Limited risk tolerance
- ❌ Expect large upside move
- ❌ Neutral or bearish outlook

**Greeks Impact**:
- Long Delta: +0.6
- Short Delta: -0.4
- Net Delta: +0.2 (mildly bullish)
- Theta: Slight decay
- Vega: Short volatility

---

### 2. Bear Put Spread
**Best For**: Moderately bearish outlook, income generation

**Setup**:
- SELL Put at higher strike
- BUY Put at lower strike
- Both same expiry

**Example**:
```json
{
  "underlyingPrice": 21500,
  "shortPut": 21500,
  "shortPutPrice": 150,
  "longPut": 21400,
  "longPutPrice": 50,
  "netCredit": 100
}
```

**Risk & Reward**:
- Max Profit: Net credit = 100
- Max Loss: Difference between strikes - net credit = (100 - 100) = 0
- Breakeven: Short strike - net credit = 21500 - 100 = 21400

**When to Use**:
- ✅ Moderately bearish/neutral outlook
- ✅ Want to collect premium
- ✅ Limited downside risk
- ❌ Expect large downside
- ❌ Bullish outlook

**Greeks Impact**:
- Short Delta: +0.4
- Long Delta: -0.1
- Net Delta: +0.3 (slightly bullish long premium)
- Theta: Works in your favor (positive)
- Vega: Long volatility

---

## Volatility Strategies

### 3. Long Straddle
**Best For**: High volatility expected, unsure of direction

**Setup**:
- BUY ATM Call
- BUY ATM Put
- Same strike, same expiry

**Example**:
```json
{
  "strikePrice": 21500,
  "callPrice": 150,
  "putPrice": 140,
  "totalCost": 290
}
```

**Risk & Reward**:
- Max Profit: Unlimited (theoretically)
- Max Loss: Total premium paid = 290
- Breakeven Up: Strike + total premium = 21500 + 290 = 21790
- Breakeven Down: Strike - total premium = 21500 - 290 = 21210

**When to Use**:
- ✅ High volatility expected
- ✅ Unsure of direction
- ✅ Event-driven (earnings, RBI policy)
- ❌ Low volatility environment
- ❌ Limited movement expected

**Greeks Impact**:
- Delta: ≈ 0 (initially direction-neutral)
- Gamma: High (increases as move happens)
- Vega: Positive (volatility makes profit)
- Theta: Negative (time decay hurts)

---

### 4. Short Strangle
**Best For**: Low volatility environment, income

**Setup**:
- SELL OTM Call
- SELL OTM Put
- Same expiry, different strikes

**Example**:
```json
{
  "shortCall": 21600,
  "shortCallPrice": 50,
  "shortPut": 21400,
  "shortPutPrice": 50,
  "netCredit": 100
}
```

**Risk & Reward**:
- Max Profit: Net credit = 100
- Max Loss: Theoretically unlimited
- Protection: Limited to strike distances

**When to Use**:
- ✅ Low volatility expected
- ✅ Sideways market
- ✅ Income generation
- ❌ High volatility environment
- ❌ Major event upcoming

**Greeks Impact**:
- Delta: ≈ 0 (neutral)
- Vega: Negative (profit from fall in IV)
- Theta: Positive (time decay helps)
- Gamma: Unfavorable at breakevens

---

## Spread Strategies

### 5. Iron Condor
**Best For**: Low volatility, high probability trades

**Setup**:
- SELL OTM Call
- BUY further OTM Call
- SELL OTM Put
- BUY further OTM Put

**Example**:
```json
{
  "shortCall": 21600,
  "shortCallPrice": 50,
  "longCall": 21700,
  "longCallPrice": 20,
  "shortPut": 21400,
  "shortPutPrice": 50,
  "longPut": 21300,
  "longPutPrice": 20,
  "netCredit": 60
}
```

**Risk & Reward**:
- Max Profit: Net credit = 60
- Max Loss: Width of spread - credit = (100 - 60) = 40
- Profit Zone: 21400 to 21600

**When to Use**:
- ✅ Neutral outlook
- ✅ Low volatility
- ✅ High probability setup
- ✅ Limited risk defined
- ❌ Volatile market
- ❌ Directional move expected

**Greeks Impact**:
- Delta: ≈ 0 (neutral)
- Vega: Negative (profit from IV drop)
- Theta: Strongly positive
- Gamma: Unfavorable at breakevens

---

### 6. Call Butterfly
**Best For**: Limited capital, low-cost plays

**Setup**:
- BUY ATM Call
- SELL 2x higher OTM Calls (different strikes)
- BUY even higher OTM Call

**Example**:
```json
{
  "lowCall": 21500,
  "lowCallPrice": 150,
  "middleCall": 21600,
  "middleCallPrice": 100,
  "highCall": 21700,
  "highCallPrice": 30,
  "netCost": 10
}
```

**Risk & Reward**:
- Max Profit: (Width of spread - net cost) × 100 = (100 - 10) × 100 = 9000
- Max Loss: Net cost = 10
- Max Profit at: Middle strike = 21600

**When to Use**:
- ✅ Directional bias (bullish/bearish)
- ✅ Large move expected but direction unclear
- ✅ Low capital requirement
- ✅ High probability at close-by strike
- ❌ Want unlimited profit potential

**Greeks Impact**:
- Delta: Peaks at middle strike
- Gamma: High near middle strike
- Theta: Positive near middle strike
- Vega: IV helps butterfly

---

## Risk Management Rules

### Position Sizing
```
Max Risk per Trade = Account Risk Limit
Example: 2% of ₹1,00,000 = ₹2,000

For Iron Condor with ₹40 max loss:
Max Quantity = ₹2,000 / ₹40 = 50 contracts
```

### Stop Loss Guidelines
| Strategy | Stop Loss Type | Level |
|----------|----------------|-------|
| Call/Put Spread | Hard Stop | 2× premium paid |
| Straddle | Hard Stop | 1.5× total premium |
| Iron Condor | Hard Stop | 1.5× max loss |
| Butterfly | Hard Stop | 3× max loss |

### Profit Taking
- Close profitable trades at 50% max profit
- Avoid holding through expiry (gamma risk)
- Lock in profits early in low volume

---

## Market Condition Matching

### High Volatility Market
✅ **Use These**:
- Long Straddles
- Long Calls/Puts
- Call Spreads (debit spreads)

❌ **Avoid These**:
- Short Calls/Puts
- Iron Condors
- Short Strangles

### Low Volatility Market
✅ **Use These**:
- Iron Condors
- Short Strangles
- Short Call/Put spreads
- Selling premium strategies

❌ **Avoid These**:
- Long Straddles/Strangles
- Long Calls/Puts
- Buying premium only

### Trending Market
✅ **Use These**:
- Directional spreads (Bull/Bear)
- Call spreads in uptrend
- Put spreads in downtrend

❌ **Avoid These**:
- Neutral strategies
- Straddles/Strangles
- Butterflies

### Ranging Market
✅ **Use These**:
- Iron Condors
- Strangles
- Butterflies
- Neutral spreads

❌ **Avoid These**:
- Directional strategies
- Wide Call/Put spreads
- Long Straddles at edges

---

## Greeks-Based Trading Rules

### Delta Strategy
- Delta 0.3-0.7: High probability (70-80% ITM at expiry)
- Delta 0.4-0.6: Standard implementation
- Delta <0.3: OTM trades, low success rate

### Theta Decay
- Positive Theta: Profits from time passing (short options)
- Negative Theta: Loses from time passing (long options)
- Sweet spot: DTE = 7-14 days for theta acceleration

### Gamma Risk
- High Gamma near ATM: Position can turn negative quickly
- Low Gamma OTM: More gradual loss if wrong direction

### Vega Sensitivity
- High Vega near ATM: Sensitive to IV changes
- Trade based on IVpercentile rank (buy when IV low, sell when IV high)

---

## Implementation with MCP Server

### Identify All Opportunities
```json
{
  "tool": "identify_trading_setups",
  "symbol": "NIFTYNXT50",
  "spotPrice": 21500
}
```

### Detailed Analysis of Specific Strategy
```json
{
  "tool": "analyze_option_chain",
  "symbol": "NIFTYNXT50",
  "spotPrice": 21500
}
// Review Greeks and moneyness for setup
```

### Calculate Risk/Reward
```json
{
  "tool": "calculate_breakeven",
  "strikePrice": 21500,
  "premium": 150,
  "optionType": "CE"
}
```

---

## Common Mistakes to Avoid

❌ **Over-leveraging**: Using max buying power without risk limits
❌ **Emotional trading**: FOMO into bad setups
❌ **Holding too long**: Waiting for max profit (rare), getting stopped
❌ **Ignoring Greeks**: Not understanding delta/theta/vega impact
❌ **Wrong IV regime**: Selling premium in high IV, buying in low IV
❌ **Position stacking**: Multiple overlapping bets
❌ **Tight exit points**: Setting stops too close to expiry

---

## Quick Reference Tables

### Strategy Comparison Matrix

| Strategy | Volatility | Direction | Complexity | Risk | Capital | Probability |
|----------|-----------|-----------|-----------|------|---------|------------|
| Call/Put | Buy | Bull/Bear | Low | High | Medium | 45% |
| Spread | Trade | Bull/Bear | Medium | Medium | Low | 55% |
| Straddle | High | Neutral | Medium | High | Medium | 50% |
| Strangle | Low | Neutral | Low | Unlimited | Low | 65% |
| Condor | Low | Neutral | High | Low | Medium | 70% |
| Butterfly | Trade | Bull/Bear | High | Low | Very Low | 65% |

### Greeks at Different Times to Expiry

| DTE | Delta | Gamma | Theta | Vega |
|-----|-------|-------|-------|------|
| 60+ | Stable | Low | Low | Higher |
| 30 | Accelerates | Medium | Accelerates | Medium |
| 7-14 | Variable | High | High | Low |
| <7 | Extreme | Very High | Very High | Very Low |

---

## Resources & Further Learning

- Zerodha Varsity: https://varsity.zerodha.com/
- Option Greeks: https://en.wikipedia.org/wiki/Greeks_(finance)
- Volatility Analysis: https://www.investopedia.com/
- Paper Trading: Use Zerodha's paper trading feature first
