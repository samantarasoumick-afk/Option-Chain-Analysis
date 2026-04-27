# Quick Start Guide - Zerodha MCP Integration

## 5-Minute Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Set Up Credentials
```bash
cp .env.example .env
# Edit .env and add your Zerodha API credentials
```

To get your credentials:
1. Go to https://kite.zerodha.com
2. Navigate to Settings → API Console
3. Generate an API token and copy your credentials

### 3. Build & Run
```bash
npm run build
npm start
```

The server will start on port 3000.

## Common Use Cases

### Check Current Market Quotes
```javascript
{
  "tool": "get_quotes",
  "symbols": ["NIFTYNXT50", "BANKNIFTY"]
}
```

### Fetch Option Chain Data
```javascript
{
  "tool": "fetch_option_chain",
  "symbol": "NIFTYNXT50"
}
```

### Analyze Options for Trading
```javascript
{
  "tool": "analyze_option_chain",
  "symbol": "BANKNIFTY",
  "spotPrice": 45000
}
```

### Find Trading Strategies
```javascript
{
  "tool": "identify_trading_setups",
  "symbol": "NIFTYNXT50",
  "spotPrice": 21500
}
```

### Get Your Portfolio Overview
```javascript
{
  "tool": "get_portfolio_analysis"
}
```

### Place an Order
```javascript
{
  "tool": "place_order",
  "symbol": "NIFTYNXT50",
  "quantity": 50,
  "price": 21500,
  "side": "BUY",
  "orderType": "LIMIT"
}
```

## Understanding the Analysis Output

### Analysis Recommendations
- **STRONG_BUY**: ATM option with high volume - most liquid trades
- **BUY**: Low IV option that may be underpriced
- **SELL**: High IV option that may be overpriced
- **NEUTRAL**: No clear directional bias

### Greeks Guide
- **Delta**: How much the option price moves for ₹1 move in underlying
- **Theta**: Daily loss due to time decay (usually negative for long options)
- **Vega**: How much option price moves if volatility increases by 1%
- **Gamma**: How much delta changes for each ₹1 move in underlying

## Environment Variables

```bash
ZERODHA_API_KEY=your_kite_api_key
ZERODHA_ACCESS_TOKEN=your_access_token
ZERODHA_USER_ID=your_user_id (e.g., XX12345)
MCP_SERVER_PORT=3000 (optional, default: 3000)
LOG_LEVEL=info (options: error, warn, info, debug)
```

## Testing Connectivity

Once the server starts, it will log:
```
info: Starting Zerodha Option Analysis MCP Server
info: Server will run on port 3000
info: Server is running and ready to accept requests
```

If you see authentication errors, verify your `.env` file has valid Zerodha credentials.

## Need Help?

1. **Check Logs**: Look in `logs/all.log` for detailed error messages
2. **Verify Credentials**: Ensure your API key and token are fresh
3. **Network Check**: Ensure your network can reach `api.kite.trade`
4. **API Status**: Check [Zerodha Status Page](https://status.zerodha.com/)

## Next Steps

- Read [README.md](./README.md) for detailed documentation
- Explore trading strategies in the analysis engine
- Set up automated checks for market opportunities
- Integrate with your trading platform

Good luck with your trading! 📈
