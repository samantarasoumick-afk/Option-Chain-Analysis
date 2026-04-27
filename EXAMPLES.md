# Testing & Examples Guide

## Getting Started with Examples

This guide provides practical examples for using the Zerodha MCP server with real-world scenarios.

## Prerequisites

1. Zerodha account with API access
2. `.env` file configured with credentials
3. Server running (`npm run dev` or `npm start`)

## Example 1: Morning Market Open Analysis

**Goal**: Get quick overview of options opportunities at market open

```bash
#!/bin/bash
# Example: morning_analysis.sh

# 1. Check current quotes for major indices
curl -X POST http://localhost:3000/tools/get_quotes \
  -H "Content-Type: application/json" \
  -d '{
    "symbols": ["NIFTYNXT50", "BANKNIFTY", "FINNIFTY"]
  }'

# 2. Fetch option chains for bullish momentum
curl -X POST http://localhost:3000/tools/fetch_option_chain \
  -H "Content-Type: application/json" \
  -d '{
    "symbol": "NIFTYNXT50"
  }'

# 3. Analyze for trading setups
curl -X POST http://localhost:3000/tools/identify_trading_setups \
  -H "Content-Type: application/json" \
  -d '{
    "symbol": "NIFTYNXT50",
    "spotPrice": 21500
  }'
```

**Expected Output**:
```json
{
  "symbol": "NIFTYNXT50",
  "setups": [
    {
      "name": "ATM Straddle",
      "strikePrice": 21500,
      "callPremium": 150,
      "putPremium": 140,
      "totalCost": 29000
    },
    {
      "name": "Call Spread",
      "longCall": 21500,
      "shortCall": 21600,
      "maxProfit": 5000
    }
  ]
}
```

## Example 2: Analyzing a Specific Option

**Goal**: Deep dive into a single option contract

```javascript
// Example: analyze_single_option.js

const options = [
  {
    symbol: "NIFTYNXT50",
    strikePrice: 21500,
    instrumentType: "CE",
    lastPrice: 150,
    bid: 148,
    ask: 152,
    volume: 5000,
    openInterest: 50000,
    impliedVolatility: 35
  }
];

// Calculate Greeks
const delta = 0.65;     // 65% directional move
const gamma = 0.008;    // Small delta changes
const theta = -0.05;    // Daily decay
const vega = 0.25;      // 25 points per 1% IV change
const rho = 0.02;       // Interest rate sensitivity

console.log(`Option Analysis for 21500 Call:`);
console.log(`Price: ₹${options[0].lastPrice}`);
console.log(`Bid-Ask: ₹${options[0].bid}-₹${options[0].ask}`);
console.log(`IV: ${options[0].impliedVolatility}%`);
console.log(`Delta: ${delta} - Move up ₹1, profit ₹${delta}`);
console.log(`Theta: -₹${Math.abs(theta)} per day`);
console.log(`Volume/OI: ${options[0].volume}/${options[0].openInterest}`);
```

## Example 3: Portfolio Risk Assessment

**Goal**: Understand your portfolio's risk exposure

```json
// Request
{
  "tool": "get_portfolio_analysis"
}

// Expected Response
{
  "totalValue": 500000,
  "totalGainLoss": 25000,
  "gainLossPercent": 5.0,
  "positions": [
    {
      "tradingsymbol": "NIFTYNXT50",
      "quantity": 1000,
      "average_price": 100,
      "close_price": 110,
      "pnl": 10000,
      "pnl_percent": 10
    }
  ],
  "riskMetrics": {
    "maxLoss": 75000,
    "maxGain": 125000,
    "riskRewardRatio": 1.67
  }
}
```

**Analysis**:
- Portfolio is up 5% (₹25,000)
- Max potential loss: ₹75,000
- Max potential gain: ₹125,000
- Risk-reward ratio: 1.67 (good - win more than lose)

## Example 4: Breakeven Analysis for Straddle

**Goal**: Know exact profit/loss zones

```json
// Scenario: Bought ATM Straddle at NIFTY 21500

// Request for Call Breakeven
{
  "tool": "calculate_breakeven",
  "strikePrice": 21500,
  "premium": 150,  // Total premium = call + put
  "optionType": "CE"
}

// Response
{
  "strikePrice": 21500,
  "premium": 150,
  "optionType": "CE",
  "breakeven": 21650,
  "profitZone": "Above 21650"
}

// Request for Put Breakeven
{
  "tool": "calculate_breakeven",
  "strikePrice": 21500,
  "premium": 150,
  "optionType": "PE"
}

// Response
{
  "strikePrice": 21500,
  "premium": 150,
  "optionType": "PE",
  "breakeven": 21350,
  "profitZone": "Below 21350"
}
```

**Interpretation**:
```
Profit Zones:
  - Below 21,350: Profit from put option
  - 21,350 to 21,650: Loss zone (limited)
  - Above 21,650: Profit from call option

Max Loss: 150 points (if settles at 21,500)
Needed Move: 150 points (0.7%) for breakeven
```

## Example 5: Bull Call Spread Setup

**Goal**: Identify and setup a bull call spread

```json
// 1. Fetch option chain
{
  "tool": "fetch_option_chain",
  "symbol": "BANKNIFTY"
}

// 2. Analyze for direction
// Looking for: Bullish market with limited capital
// Spot Price: 45000

// 3. Setup positions:
// BUY 45000 Call at 250 (deeper ITM, higher price)
// SELL 45100 Call at 150 (OTM, lower price)
// Net Debit: 250 - 150 = 100

// 4. Calculate Risk/Reward
{
  "maxProfit": "100 - 100 = 0",  // Width minus debit
  "maxLoss": 100,
  "breakeven": 45100,            // Long call strike + debit
  "requiredMove": "100 points up",
  "probability": "55-60%"
}

// 5. Place Orders
// Order 1: BUY 45000 Call
{
  "tool": "place_order",
  "symbol": "BANKNIFTY45000CE",
  "quantity": 50,
  "price": 250,
  "side": "BUY",
  "orderType": "LIMIT"
}

// Order 2: SELL 45100 Call
{
  "tool": "place_order",
  "symbol": "BANKNIFTY45100CE",
  "quantity": 50,
  "price": 150,
  "side": "SELL",
  "orderType": "LIMIT"
}
```

## Example 6: Iron Condor - High Probability Trade

**Goal**: Setup an iron condor in a sideways market

```javascript
// Scenario: NIFTY expected to stay between 21300-21700
const spotPrice = 21500;

// Positions to sell (collect premium):
const sells = [
  { strike: 21600, iv: 20, delta: 0.4 },  // Sell call
  { strike: 21400, iv: 20, delta: -0.4 }  // Sell put
];

// Positions to buy (protection):
const buys = [
  { strike: 21700, iv: 15, delta: 0.2 },  // Buy call
  { strike: 21300, iv: 15, delta: -0.2 }  // Buy put
];

// Analysis:
const analysis = {
  profitZone: "21400 to 21600",
  maxProfit: "Net credit collected",
  maxLoss: "Width of spread - credit",
  probability: "70%",
  daysToExpiry: 14,
  totalGreeks: {
    delta: 0.15,        // Slightly bullish
    theta: 0.50,        // 0.50 points profit per day
    vega: -0.30         // Benefits from IV drop
  }
};

console.log(`Iron Condor Analysis:`);
console.log(`Max Profit Zone: ${analysis.profitZone}`);
console.log(`Daily Theta Decay Profit: ₹${analysis.totalGreeks.theta * 100}`);
console.log(`Success Probability: ${analysis.probability}`);
```

## Example 7: Real-time Monitoring Script

**Goal**: Monitor positions and alert on key changes

```typescript
// monitoring_bot.ts

import axios from 'axios';

async function monitorPortfolio() {
  const checkInterval = 60000; // Check every 60 seconds
  
  setInterval(async () => {
    try {
      // Get current positions
      const response = await axios.post('http://localhost:3000/tools/get_positions');
      const positions = response.data.positions;
      
      positions.forEach(pos => {
        // Alert on 2% loss
        if (pos.pnl_percent < -2) {
          console.log(`🚨 ALERT: ${pos.tradingsymbol} down 2%!`);
          console.log(`Current P&L: ₹${pos.pnl}`);
        }
        
        // Alert on 5% gain (take profit)
        if (pos.pnl_percent > 5) {
          console.log(`✅ PROFIT: ${pos.tradingsymbol} up 5%`);
          console.log(`Consider closing position`);
        }
      });
      
    } catch (error) {
      console.error('Error checking portfolio:', error);
    }
  }, checkInterval);
}

monitorPortfolio();
```

## Testing Checklist

### Basic Connectivity ✓
- [ ] Server starts without errors
- [ ] Logs show "Server is running"
- [ ] No auth errors with credentials

### API Functionality ✓
- [ ] `get_quotes` returns valid prices
- [ ] `fetch_option_chain` returns contracts
- [ ] `analyze_option_chain` provides recommendations
- [ ] `get_positions` shows portfolio
- [ ] `identify_trading_setups` detects strategies

### Data Validation ✓
- [ ] Option chain has Greeks
- [ ] Quotes have bid-ask spreads
- [ ] Prices are realistic
- [ ] Expiry dates are valid

### Error Handling ✓
- [ ] Invalid symbol returns error
- [ ] Auth failure handled gracefully
- [ ] Network error returns message
- [ ] Edge cases (zero positions) handled

## Performance Testing

### Query Response Times

```bash
# Test option chain fetch (should be <1 second)
time curl -X POST http://localhost:3000/tools/fetch_option_chain \
  -d '{"symbol":"NIFTYNXT50"}'

# Test analysis (should be <2 seconds)
time curl -X POST http://localhost:3000/tools/analyze_option_chain \
  -d '{"symbol":"NIFTYNXT50","spotPrice":21500}'
```

### Load Testing

```bash
# Test with concurrent requests
ab -n 100 -c 10 http://localhost:3000/tools/get_quotes

# Expected: All requests complete in <5 seconds
```

## Troubleshooting Examples

### Issue: 401 Unauthorized

```
Error: Unauthorized: Access token may have expired
```

**Solution**:
```bash
1. Go to https://kite.zerodha.com/app/settings/tokens
2. Generate new access token
3. Update .env file
4. Restart server
```

### Issue: Invalid Symbol

```
Error: Symbol not found in Zerodha database
```

**Solution**:
```json
{
  "tool": "search_instrument",
  "query": "NIFTY"
  // Returns exact symbols to use
}
```

### Issue: Order Rejected

```
Error: Order rejected - invalid quantity
```

**Solution**:
- Zerodha requires minimum quantities per symbol
- Check lot size (usually 50 for indices)
- Ensure quantity is multiple of lot size

## Integration Examples

### With Python Analysis

```python
import requests
import json

def analyze_options(symbol, spot_price):
    url = "http://localhost:3000/tools/analyze_option_chain"
    payload = {
        "symbol": symbol,
        "spotPrice": spot_price
    }
    
    response = requests.post(url, json=payload)
    analysis = response.json()
    
    # Filter strong recommendations
    strong_buys = [a for a in analysis['analysis'] 
                   if a['recommendation'] == 'STRONG_BUY']
    
    return {
        'symbol': symbol,
        'strong_opportunities': len(strong_buys),
        'details': strong_buys
    }

# Usage
result = analyze_options('NIFTYNXT50', 21500)
print(json.dumps(result, indent=2))
```

### With Pandas Data Analysis

```python
import pandas as pd
import requests

def get_portfolio_dataframe():
    response = requests.post(
        "http://localhost:3000/tools/get_portfolio_analysis"
    )
    data = response.json()
    
    # Create DataFrame from positions
    df = pd.DataFrame(data['positions'])
    
    # Analysis
    print(f"Total Value: ₹{data['totalValue']:,.0f}")
    print(f"Total P&L: ₹{data['totalGainLoss']:,.0f}")
    print(f"Risk-Reward: {data['riskMetrics']['riskRewardRatio']:.2f}")
    
    # By symbol stats
    print("\nPosition Analysis:")
    print(df.groupby('tradingsymbol').agg({
        'pnl': 'sum',
        'quantity': 'sum'
    }))
    
    return df

df = get_portfolio_dataframe()
```

## Next Steps

1. **Paper Trade First**: Use simulated trading before real money
2. **Start Small**: Trade single contracts initially
3. **Track Results**: Keep a trade journal
4. **Backtest Strategies**: Use historical data to verify approach
5. **Scale Gradually**: Increase position size as confidence grows

## Quick Reference Commands

```bash
# Start server
npm start

# Development mode (hot reload)  
npm run dev

# Check logs
tail -f logs/all.log

# Test connectivity
curl http://localhost:3000/tools/test

# Kill server
pkill -f "node dist/index.js"
```

---

**Remember**: Always paper trade first, validate analysis before trading real money, and use proper risk management!
